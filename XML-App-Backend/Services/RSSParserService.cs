using System.Text.RegularExpressions;
using System.Xml.Linq;
using Microsoft.Extensions.Caching.Memory;
using XML_App_Backend.Models;

namespace XML_App_Backend.Services;

/// <summary>
/// Service for parsing and validating RSS feeds
/// </summary>
public class RSSParserService
{
    private readonly HttpClient _httpClient;
    private readonly ILogger<RSSParserService> _logger;
    private readonly IMemoryCache _cache;
    private const int CacheDurationMinutes = 15;

    public RSSParserService(HttpClient httpClient, ILogger<RSSParserService> logger, IMemoryCache cache)
    {
        _httpClient = httpClient;
        _logger = logger;
        _cache = cache;
    }

    /// <summary>
    /// Validates URL format
    /// </summary>
    public (bool IsValid, string? Error) ValidateUrl(string url)
    {
        if (string.IsNullOrWhiteSpace(url))
        {
            return (false, "URL is required");
        }

        if (!Uri.TryCreate(url, UriKind.Absolute, out var uriResult))
        {
            return (false, "Invalid URL format");
        }

        if (uriResult.Scheme != Uri.UriSchemeHttp && uriResult.Scheme != Uri.UriSchemeHttps)
        {
            return (false, "URL must use HTTP or HTTPS protocol");
        }

        return (true, null);
    }

    /// <summary>
    /// Fetches RSS feed from URL with caching
    /// </summary>
    public async Task<(bool Success, string? XmlContent, string? Error)> FetchRSSFeed(string url)
    {
        // Generate cache key based on URL
        var cacheKey = $"rss_feed_{url}";

        // Try to get from cache first
        if (_cache.TryGetValue(cacheKey, out string? cachedContent) && !string.IsNullOrWhiteSpace(cachedContent))
        {
            _logger.LogInformation("Returning cached RSS feed for URL: {Url}", url);
            return (true, cachedContent, null);
        }

        try
        {
            _httpClient.DefaultRequestHeaders.Clear();
            _httpClient.DefaultRequestHeaders.Add("User-Agent", "Mozilla/5.0 (compatible; RSS-Parser/1.0)");
            _httpClient.DefaultRequestHeaders.Add("Accept", "application/rss+xml, application/xml, text/xml, application/atom+xml");

            var response = await _httpClient.GetAsync(url);

            if (!response.IsSuccessStatusCode)
            {
                return (false, null, $"HTTP {(int)response.StatusCode}: {response.ReasonPhrase}");
            }

            var content = await response.Content.ReadAsStringAsync();

            if (string.IsNullOrWhiteSpace(content))
            {
                return (false, null, "Empty response received from server");
            }

            // Cache the successful response
            var cacheOptions = new MemoryCacheEntryOptions
            {
                AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(CacheDurationMinutes),
                SlidingExpiration = TimeSpan.FromMinutes(CacheDurationMinutes / 3) // 5 minutes
            };

            _cache.Set(cacheKey, content, cacheOptions);
            _logger.LogInformation("Cached RSS feed for URL: {Url} for {Minutes} minutes", url, CacheDurationMinutes);

            return (true, content, null);
        }
        catch (HttpRequestException ex)
        {
            _logger.LogError(ex, "HTTP request failed for URL: {Url}", url);
            return (false, null, $"Network error: {ex.Message}");
        }
        catch (TaskCanceledException ex)
        {
            _logger.LogError(ex, "Request timeout for URL: {Url}", url);
            return (false, null, "Request timeout - server took too long to respond");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Unexpected error fetching RSS feed from URL: {Url}", url);
            return (false, null, $"Unexpected error: {ex.Message}");
        }
    }

    /// <summary>
    /// Validates XML structure
    /// </summary>
    public (bool IsValid, string? Error) ValidateXML(string xmlContent)
    {
        try
        {
            // Remove BOM if present
            xmlContent = xmlContent.Trim().TrimStart('\uFEFF');

            var doc = XDocument.Parse(xmlContent);
            var root = doc.Root;

            if (root == null)
            {
                return (false, "XML document has no root element");
            }

            // Check for RSS 2.0
            if (root.Name.LocalName.Equals("rss", StringComparison.OrdinalIgnoreCase))
            {
                var channel = root.Element("channel");
                if (channel == null)
                {
                    return (false, "RSS feed missing channel element");
                }

                var title = channel.Element("title");
                var link = channel.Element("link");

                if (title == null || link == null)
                {
                    return (false, "RSS feed missing required channel elements (title, link)");
                }

                return (true, null);
            }

            // Check for Atom feed
            if (root.Name.LocalName.Equals("feed", StringComparison.OrdinalIgnoreCase))
            {
                var ns = root.GetDefaultNamespace();
                var title = root.Element(ns + "title");
                var id = root.Element(ns + "id");

                if (title == null || id == null)
                {
                    return (false, "Atom feed missing required elements (title, id)");
                }

                return (true, null);
            }

            return (false, "Not a valid RSS or Atom feed");
        }
        catch (System.Xml.XmlException ex)
        {
            _logger.LogError(ex, "XML parsing error");
            return (false, $"XML parsing error: {ex.Message}");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Unexpected error validating XML");
            return (false, $"Validation error: {ex.Message}");
        }
    }

    /// <summary>
    /// Parses RSS feed XML content
    /// </summary>
    public (bool Success, RSSFeed? Feed, string? Error) ParseRSSFeed(string xmlContent)
    {
        try
        {
            xmlContent = xmlContent.Trim().TrimStart('\uFEFF');
            var doc = XDocument.Parse(xmlContent);
            var root = doc.Root;

            if (root == null)
            {
                return (false, null, "Invalid XML document");
            }

            RSSFeed feed;

            // Parse RSS 2.0
            if (root.Name.LocalName.Equals("rss", StringComparison.OrdinalIgnoreCase))
            {
                feed = ParseRSS20(root);
            }
            // Parse Atom
            else if (root.Name.LocalName.Equals("feed", StringComparison.OrdinalIgnoreCase))
            {
                feed = ParseAtom(root);
            }
            else
            {
                return (false, null, "Unsupported feed format");
            }

            if (feed.Items.Count == 0)
            {
                return (false, null, "RSS feed contains no items");
            }

            return (true, feed, null);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error parsing RSS feed");
            return (false, null, $"Parsing error: {ex.Message}");
        }
    }

    private RSSFeed ParseRSS20(XElement root)
    {
        var channel = root.Element("channel")!;
        var feed = new RSSFeed
        {
            Title = GetElementValue(channel, "title") ?? "Untitled Feed",
            Description = GetElementValue(channel, "description") ?? "",
            Link = GetElementValue(channel, "link") ?? "",
            Language = GetElementValue(channel, "language"),
            Copyright = GetElementValue(channel, "copyright"),
            LastBuildDate = GetElementValue(channel, "lastBuildDate"),
            PubDate = GetElementValue(channel, "pubDate")
        };

        var items = channel.Elements("item").ToList();
        for (int i = 0; i < items.Count; i++)
        {
            feed.Items.Add(ParseRSSItem(items[i], i));
        }

        return feed;
    }

    private RSSItem ParseRSSItem(XElement item, int index)
    {
        var title = GetElementValue(item, "title") ?? "Untitled";
        var link = GetElementValue(item, "link") ?? "";
        var guid = GetElementValue(item, "guid") ?? link ?? $"item-{index}";

        var categories = item.Elements("category")
            .Select(c => c.Value)
            .Where(c => !string.IsNullOrWhiteSpace(c))
            .ToList();

        var enclosureElement = item.Element("enclosure");
        RSSEnclosure? enclosure = null;
        if (enclosureElement != null)
        {
            enclosure = new RSSEnclosure
            {
                Url = enclosureElement.Attribute("url")?.Value ?? "",
                Type = enclosureElement.Attribute("type")?.Value ?? "",
                Length = enclosureElement.Attribute("length")?.Value
            };
        }

        // Try to get content from various possible elements
        var content = GetElementValue(item, "content:encoded") 
            ?? GetElementValue(item, "content") 
            ?? GetElementValue(item, "description");

        return new RSSItem
        {
            Id = guid,
            Title = title,
            Link = link ?? "",
            Description = StripHtml(GetElementValue(item, "description") ?? ""),
            PubDate = GetElementValue(item, "pubDate") ?? GetElementValue(item, "published") ?? "",
            Author = GetElementValue(item, "author") ?? GetElementValue(item, "dc:creator") ?? GetElementValue(item, "creator"),
            Category = categories.Any() ? categories : null,
            Guid = guid,
            Enclosure = enclosure,
            Content = content
        };
    }

    private RSSFeed ParseAtom(XElement root)
    {
        var ns = root.GetDefaultNamespace();
        
        var feed = new RSSFeed
        {
            Title = GetElementValue(root, "title", ns) ?? "Untitled Feed",
            Description = GetElementValue(root, "subtitle", ns) ?? "",
            Link = root.Elements(ns + "link")
                .FirstOrDefault(l => l.Attribute("rel")?.Value == "alternate")
                ?.Attribute("href")?.Value ?? "",
            Language = root.Attribute(XNamespace.Xml + "lang")?.Value,
            LastBuildDate = GetElementValue(root, "updated", ns)
        };

        var entries = root.Elements(ns + "entry").ToList();
        for (int i = 0; i < entries.Count; i++)
        {
            feed.Items.Add(ParseAtomEntry(entries[i], ns, i));
        }

        return feed;
    }

    private RSSItem ParseAtomEntry(XElement entry, XNamespace ns, int index)
    {
        var id = GetElementValue(entry, "id", ns) ?? $"entry-{index}";
        var link = entry.Elements(ns + "link")
            .FirstOrDefault(l => l.Attribute("rel")?.Value == "alternate")
            ?.Attribute("href")?.Value ?? "";

        var authorElement = entry.Element(ns + "author");
        var author = authorElement != null 
            ? GetElementValue(authorElement, "name", ns) 
            : null;

        return new RSSItem
        {
            Id = id,
            Title = GetElementValue(entry, "title", ns) ?? "Untitled",
            Link = link,
            Description = StripHtml(GetElementValue(entry, "summary", ns) ?? GetElementValue(entry, "content", ns) ?? ""),
            PubDate = GetElementValue(entry, "updated", ns) ?? GetElementValue(entry, "published", ns) ?? "",
            Author = author,
            Guid = id,
            Content = GetElementValue(entry, "content", ns)
        };
    }

    private string? GetElementValue(XElement parent, string elementName, XNamespace? ns = null)
    {
        XElement? element;
        
        if (ns != null)
        {
            element = parent.Element(ns + elementName);
        }
        else if (elementName.Contains(':'))
        {
            // Handle namespaced elements like "content:encoded" or "dc:creator"
            var parts = elementName.Split(':');
            if (parts.Length == 2)
            {
                // Try to find namespace in the document
                var nsName = parent.GetNamespaceOfPrefix(parts[0]);
                if (nsName != null && nsName != XNamespace.None)
                {
                    element = parent.Element(nsName + parts[1]);
                }
                else
                {
                    // Fallback: try without namespace
                    element = parent.Elements()
                        .FirstOrDefault(e => e.Name.LocalName.Equals(parts[1], StringComparison.OrdinalIgnoreCase));
                }
            }
            else
            {
                element = parent.Element(elementName);
            }
        }
        else
        {
            element = parent.Element(elementName);
        }
        
        return element?.Value;
    }

    private string StripHtml(string input)
    {
        if (string.IsNullOrWhiteSpace(input))
            return input;

        // Remove HTML tags
        var stripped = Regex.Replace(input, "<.*?>", string.Empty);
        
        // Decode HTML entities
        stripped = System.Net.WebUtility.HtmlDecode(stripped);
        
        return stripped.Trim();
    }
}
