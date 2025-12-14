using System.Text;
using System.Text.RegularExpressions;
using System.Xml;
using System.Xml.Linq;
using XML_App_Backend.Models;

namespace XML_App_Backend.Services;

/// <summary>
/// Custom StringWriter that uses UTF-8 encoding
/// </summary>
public class Utf8StringWriter : StringWriter
{
    public override Encoding Encoding => Encoding.UTF8;
}

/// <summary>
/// Service for exporting RSS feeds to XML format
/// </summary>
public class XMLExportService
{
    private readonly ILogger<XMLExportService> _logger;

    public XMLExportService(ILogger<XMLExportService> logger)
    {
        _logger = logger;
    }

    /// <summary>
    /// Validates RSS feed data before export
    /// </summary>
    public (bool IsValid, List<string> Errors) ValidateRSSFeed(RSSFeed feed)
    {
        var errors = new List<string>();

        // Validate feed-level required fields
        if (string.IsNullOrWhiteSpace(feed.Title))
            errors.Add("Feed title is required");
        
        if (feed.Link != null && (!Uri.TryCreate(feed.Link, UriKind.Absolute, out var feedUri) || 
                 (feedUri.Scheme != Uri.UriSchemeHttp && feedUri.Scheme != Uri.UriSchemeHttps)))
            errors.Add("Feed link must be a valid HTTP/HTTPS URL");

        // Validate items
        if (feed.Items == null || feed.Items.Count == 0)
        {
            errors.Add("Feed must contain at least one item");
        }
        else
        {
            for (int i = 0; i < feed.Items.Count; i++)
            {
                var item = feed.Items[i];
                var itemErrors = ValidateRSSItem(item, i);
                errors.AddRange(itemErrors);
            }
        }

        return (errors.Count == 0, errors);
    }

    /// <summary>
    /// Validates an individual RSS item
    /// </summary>
    private List<string> ValidateRSSItem(RSSItem item, int index)
    {
        var errors = new List<string>();
        var itemPrefix = $"Item {index + 1}";

        // Title is required
        if (string.IsNullOrWhiteSpace(item.Title))
            errors.Add($"{itemPrefix}: Title is required");

        // Link validation
        if (!string.IsNullOrWhiteSpace(item.Link))
        {
            if (!Uri.TryCreate(item.Link, UriKind.Absolute, out var uri) || 
                (uri.Scheme != Uri.UriSchemeHttp && uri.Scheme != Uri.UriSchemeHttps))
                errors.Add($"{itemPrefix}: Link must be a valid HTTP/HTTPS URL");
        }

        // PubDate validation (if provided)
        if (!string.IsNullOrWhiteSpace(item.PubDate))
        {
            if (!DateTime.TryParse(item.PubDate, out _))
                errors.Add($"{itemPrefix}: PubDate must be a valid date format");
        }

        // Enclosure validation
        if (item.Enclosure != null)
        {
            if (string.IsNullOrWhiteSpace(item.Enclosure.Url))
                errors.Add($"{itemPrefix}: Enclosure URL is required when enclosure is present");
            else if (!Uri.TryCreate(item.Enclosure.Url, UriKind.Absolute, out var encUri))
                errors.Add($"{itemPrefix}: Enclosure URL must be a valid URL");

            if (string.IsNullOrWhiteSpace(item.Enclosure.Type))
                errors.Add($"{itemPrefix}: Enclosure type is required when enclosure is present");
        }

        return errors;
    }

    /// <summary>
    /// Exports RSS feed to XML string (RSS 2.0 format)
    /// </summary>
    public (bool Success, string? XmlContent, string? Error) ExportToXML(RSSFeed feed, string feedFormat = "rss2.0")
    {
        try
        {
            // Validate feed before export
            var (isValid, errors) = ValidateRSSFeed(feed);
            if (!isValid)
            {
                var errorMessage = "Validation failed:\n" + string.Join("\n", errors);
                _logger.LogWarning("Feed validation failed: {Errors}", errorMessage);
                return (false, null, errorMessage);
            }

            string xmlContent = feedFormat.ToLower() switch
            {
                "atom" => GenerateAtomFeed(feed),
                _ => GenerateRSS20Feed(feed)
            };

            _logger.LogInformation("Successfully generated {Format} XML with {Count} items", 
                feedFormat, feed.Items.Count);

            return (true, xmlContent, null);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error exporting feed to XML");
            return (false, null, $"Error generating XML: {ex.Message}");
        }
    }

    /// <summary>
    /// Generates RSS 2.0 format XML
    /// </summary>
    private string GenerateRSS20Feed(RSSFeed feed)
    {
        var settings = new XmlWriterSettings
        {
            Indent = true,
            IndentChars = "  ",
            Encoding = Encoding.UTF8,
            OmitXmlDeclaration = false
        };

        using var stringWriter = new Utf8StringWriter();
        using var writer = XmlWriter.Create(stringWriter, settings);

        writer.WriteStartDocument();
        writer.WriteStartElement("rss");
        writer.WriteAttributeString("version", "2.0");
        
        // Add namespaces for extended content
        writer.WriteAttributeString("xmlns", "content", null, "http://purl.org/rss/1.0/modules/content/");
        writer.WriteAttributeString("xmlns", "dc", null, "http://purl.org/dc/elements/1.1/");

        writer.WriteStartElement("channel");

        // Required channel elements
        WriteElementIfNotEmpty(writer, "title", SanitizeXmlContent(feed.Title));
        WriteElementIfNotEmpty(writer, "link", SanitizeXmlContent(feed.Link));
        WriteElementIfNotEmpty(writer, "description", SanitizeXmlContent(feed.Description));

        // Optional channel elements
        WriteElementIfNotEmpty(writer, "language", SanitizeXmlContent(feed.Language));
        WriteElementIfNotEmpty(writer, "copyright", SanitizeXmlContent(feed.Copyright));
        WriteElementIfNotEmpty(writer, "lastBuildDate", SanitizeXmlContent(feed.LastBuildDate));
        WriteElementIfNotEmpty(writer, "pubDate", SanitizeXmlContent(feed.PubDate));

        // Write items
        foreach (var item in feed.Items)
        {
            WriteRSSItem(writer, item);
        }

        writer.WriteEndElement(); // channel
        writer.WriteEndElement(); // rss
        writer.WriteEndDocument();
        writer.Flush(); // Ensure all data is written

        return stringWriter.ToString();
    }

    /// <summary>
    /// Writes an individual RSS item
    /// </summary>
    private void WriteRSSItem(XmlWriter writer, RSSItem item)
    {
        writer.WriteStartElement("item");

        WriteElementIfNotEmpty(writer, "title", SanitizeXmlContent(item.Title));
        WriteElementIfNotEmpty(writer, "link", SanitizeXmlContent(item.Link));
        WriteElementIfNotEmpty(writer, "description", SanitizeXmlContent(item.Description));
        WriteElementIfNotEmpty(writer, "pubDate", SanitizeXmlContent(item.PubDate));

        // Author with namespace support
        if (!string.IsNullOrWhiteSpace(item.Author))
        {
            // Try dc:creator first (more common), fallback to author
            writer.WriteElementString("dc", "creator", "http://purl.org/dc/elements/1.1/", SanitizeXmlContent(item.Author));
        }

        // Categories
        if (item.Category != null && item.Category.Count > 0)
        {
            foreach (var category in item.Category)
            {
                if (!string.IsNullOrWhiteSpace(category))
                {
                    writer.WriteElementString("category", SanitizeXmlContent(category));
                }
            }
        }

        // GUID
        if (!string.IsNullOrWhiteSpace(item.Guid))
        {
            writer.WriteStartElement("guid");
            writer.WriteAttributeString("isPermaLink", "false");
            writer.WriteString(SanitizeXmlContent(item.Guid));
            writer.WriteEndElement();
        }

        // Enclosure
        if (item.Enclosure != null && !string.IsNullOrWhiteSpace(item.Enclosure.Url))
        {
            writer.WriteStartElement("enclosure");
            writer.WriteAttributeString("url", SanitizeXmlContent(item.Enclosure.Url));
            writer.WriteAttributeString("type", SanitizeXmlContent(item.Enclosure.Type ?? ""));
            if (!string.IsNullOrWhiteSpace(item.Enclosure.Length))
            {
                writer.WriteAttributeString("length", SanitizeXmlContent(item.Enclosure.Length));
            }
            writer.WriteEndElement();
        }

        // Content (extended)
        if (!string.IsNullOrWhiteSpace(item.Content))
        {
            writer.WriteElementString("content", "encoded", "http://purl.org/rss/1.0/modules/content/", SanitizeXmlContent(item.Content));
        }

        writer.WriteEndElement(); // item
    }

    /// <summary>
    /// Generates Atom format XML
    /// </summary>
    private string GenerateAtomFeed(RSSFeed feed)
    {
        XNamespace atom = "http://www.w3.org/2005/Atom";
        
        var feedElement = new XElement(atom + "feed",
            new XElement(atom + "title", SanitizeXmlContent(feed.Title)),
            new XElement(atom + "link", new XAttribute("href", SanitizeXmlContent(feed.Link))),
            new XElement(atom + "id", SanitizeXmlContent(feed.Link)),
            new XElement(atom + "updated", DateTime.UtcNow.ToString("yyyy-MM-ddTHH:mm:ssZ"))
        );

        if (!string.IsNullOrWhiteSpace(feed.Description))
        {
            feedElement.Add(new XElement(atom + "subtitle", SanitizeXmlContent(feed.Description)));
        }

        // Add items as entries
        foreach (var item in feed.Items)
        {
            var entry = new XElement(atom + "entry",
                new XElement(atom + "title", SanitizeXmlContent(item.Title)),
                new XElement(atom + "id", SanitizeXmlContent(item.Guid ?? item.Link ?? item.Id))
            );

            if (!string.IsNullOrWhiteSpace(item.Link))
            {
                entry.Add(new XElement(atom + "link", new XAttribute("href", SanitizeXmlContent(item.Link))));
            }

            if (!string.IsNullOrWhiteSpace(item.Description))
            {
                entry.Add(new XElement(atom + "summary", SanitizeXmlContent(item.Description)));
            }

            if (!string.IsNullOrWhiteSpace(item.Content))
            {
                entry.Add(new XElement(atom + "content", 
                    new XAttribute("type", "html"), SanitizeXmlContent(item.Content)));
            }

            if (!string.IsNullOrWhiteSpace(item.Author))
            {
                entry.Add(new XElement(atom + "author",
                    new XElement(atom + "name", SanitizeXmlContent(item.Author))));
            }

            if (!string.IsNullOrWhiteSpace(item.PubDate))
            {
                entry.Add(new XElement(atom + "updated", SanitizeXmlContent(item.PubDate)));
            }

            if (item.Category != null && item.Category.Count > 0)
            {
                foreach (var category in item.Category)
                {
                    if (!string.IsNullOrWhiteSpace(category))
                    {
                        entry.Add(new XElement(atom + "category", new XAttribute("term", SanitizeXmlContent(category))));
                    }
                }
            }

            feedElement.Add(entry);
        }

        var document = new XDocument(
            new XDeclaration("1.0", "utf-8", null),
            feedElement
        );

        return document.ToString();
    }

    /// <summary>
    /// Helper method to write element only if value is not empty
    /// </summary>
    private void WriteElementIfNotEmpty(XmlWriter writer, string elementName, string? value)
    {
        if (!string.IsNullOrWhiteSpace(value))
        {
            writer.WriteElementString(elementName, value);
        }
    }

    /// <summary>
    /// Sanitizes XML content to prevent invalid characters
    /// </summary>
    public string SanitizeXmlContent(string? content)
    {
        if (string.IsNullOrEmpty(content))
            return string.Empty;

        var sb = new StringBuilder(content.Length);
        foreach (char c in content)
        {
            // Allow valid XML characters
            if (XmlConvert.IsXmlChar(c))
            {
                sb.Append(c);
            }
            else
            {
                // Replace invalid characters with space
                sb.Append(' ');
            }
        }
        
        var sanitized = sb.ToString();
        
        // Additional cleanup: remove control characters except tab, newline, carriage return
        sanitized = System.Text.RegularExpressions.Regex.Replace(
            sanitized, 
            @"[\x00-\x08\x0B\x0C\x0E-\x1F]", 
            ""
        );

        return sanitized;
    }
}
