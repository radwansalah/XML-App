using FluentAssertions;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Logging;
using Moq;
using Moq.Protected;
using System.Net;
using System.Text;
using XML_App_Backend.Services;

namespace XML_App_Backend_Tests.Services;

/// <summary>
/// Comprehensive unit tests for RSSParserService
/// Tests cover: URL validation, HTTP fetching, XML parsing, error handling, edge cases
/// </summary>
public class RSSParserServiceTests : IDisposable
{
    private readonly Mock<ILogger<RSSParserService>> _mockLogger;
    private readonly Mock<HttpMessageHandler> _mockHttpMessageHandler;
    private readonly HttpClient _httpClient;
    private readonly IMemoryCache _memoryCache;
    private readonly RSSParserService _service;
    private readonly string _testDataPath;

    public RSSParserServiceTests()
    {
        _mockLogger = new Mock<ILogger<RSSParserService>>();
        _mockHttpMessageHandler = new Mock<HttpMessageHandler>();
        _httpClient = new HttpClient(_mockHttpMessageHandler.Object)
        {
            Timeout = TimeSpan.FromSeconds(30)
        };
        _memoryCache = new MemoryCache(new MemoryCacheOptions());
        _service = new RSSParserService(_httpClient, _mockLogger.Object, _memoryCache);
        
        // Get test data path
        var currentDirectory = Directory.GetCurrentDirectory();
        _testDataPath = Path.Combine(currentDirectory, "TestData");
    }

    public void Dispose()
    {
        _httpClient?.Dispose();
        _memoryCache?.Dispose();
        GC.SuppressFinalize(this);
    }

    #region URL Validation Tests

    [Fact]
    public void ValidateUrl_WithValidHttpUrl_ShouldReturnValid()
    {
        // Arrange
        var url = "http://example.com/feed.xml";

        // Act
        var (isValid, error) = _service.ValidateUrl(url);

        // Assert
        isValid.Should().BeTrue();
        error.Should().BeNull();
    }

    [Fact]
    public void ValidateUrl_WithValidHttpsUrl_ShouldReturnValid()
    {
        // Arrange
        var url = "https://example.com/feed.xml";

        // Act
        var (isValid, error) = _service.ValidateUrl(url);

        // Assert
        isValid.Should().BeTrue();
        error.Should().BeNull();
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void ValidateUrl_WithEmptyOrNullUrl_ShouldReturnInvalid(string? url)
    {
        // Act
        var (isValid, error) = _service.ValidateUrl(url!);

        // Assert
        isValid.Should().BeFalse();
        error.Should().Be("URL is required");
    }

    [Theory]
    [InlineData("not-a-url")]
    [InlineData("htp://wrong-protocol.com")]
    [InlineData("://missing-scheme.com")]
    [InlineData("example.com")]
    public void ValidateUrl_WithInvalidFormat_ShouldReturnInvalid(string url)
    {
        // Act
        var (isValid, error) = _service.ValidateUrl(url);

        // Assert
        isValid.Should().BeFalse();
        error.Should().NotBeNullOrEmpty();
    }

    [Theory]
    [InlineData("ftp://example.com/feed.xml")]
    [InlineData("file:///path/to/feed.xml")]
    [InlineData("mailto:test@example.com")]
    public void ValidateUrl_WithNonHttpProtocol_ShouldReturnInvalid(string url)
    {
        // Act
        var (isValid, error) = _service.ValidateUrl(url);

        // Assert
        isValid.Should().BeFalse();
        error.Should().Be("URL must use HTTP or HTTPS protocol");
    }

    [Theory]
    [InlineData("https://example.com/feed?param=value")]
    [InlineData("https://example.com:8080/feed.xml")]
    [InlineData("https://sub.domain.example.com/path/to/feed")]
    public void ValidateUrl_WithComplexValidUrls_ShouldReturnValid(string url)
    {
        // Act
        var (isValid, error) = _service.ValidateUrl(url);

        // Assert
        isValid.Should().BeTrue();
        error.Should().BeNull();
    }

    #endregion

    #region HTTP Fetching Tests

    [Fact]
    public async Task FetchRSSFeed_WithSuccessfulResponse_ShouldReturnContent()
    {
        // Arrange
        var url = "https://example.com/feed.xml";
        var xmlContent = "<?xml version=\"1.0\"?><rss><channel><title>Test</title></channel></rss>";
        
        SetupHttpResponse(HttpStatusCode.OK, xmlContent);

        // Act
        var (success, content, error) = await _service.FetchRSSFeed(url);

        // Assert
        success.Should().BeTrue();
        content.Should().Be(xmlContent);
        error.Should().BeNull();
    }

    [Fact]
    public async Task FetchRSSFeed_WithEmptyResponse_ShouldReturnError()
    {
        // Arrange
        var url = "https://example.com/feed.xml";
        SetupHttpResponse(HttpStatusCode.OK, "");

        // Act
        var (success, content, error) = await _service.FetchRSSFeed(url);

        // Assert
        success.Should().BeFalse();
        content.Should().BeNull();
        error.Should().Be("Empty response received from server");
    }

    [Theory]
    [InlineData(HttpStatusCode.NotFound, "HTTP 404: Not Found")]
    [InlineData(HttpStatusCode.InternalServerError, "HTTP 500: Internal Server Error")]
    [InlineData(HttpStatusCode.BadRequest, "HTTP 400: Bad Request")]
    [InlineData(HttpStatusCode.Unauthorized, "HTTP 401: Unauthorized")]
    [InlineData(HttpStatusCode.Forbidden, "HTTP 403: Forbidden")]
    public async Task FetchRSSFeed_WithErrorStatusCode_ShouldReturnError(HttpStatusCode statusCode, string expectedError)
    {
        // Arrange
        var url = "https://example.com/feed.xml";
        SetupHttpResponse(statusCode, "Error content");

        // Act
        var (success, content, error) = await _service.FetchRSSFeed(url);

        // Assert
        success.Should().BeFalse();
        content.Should().BeNull();
        error.Should().Contain(expectedError);
    }

    [Fact]
    public async Task FetchRSSFeed_WithHttpRequestException_ShouldReturnNetworkError()
    {
        // Arrange
        var url = "https://example.com/feed.xml";
        _mockHttpMessageHandler.Protected()
            .Setup<Task<HttpResponseMessage>>(
                "SendAsync",
                ItExpr.IsAny<HttpRequestMessage>(),
                ItExpr.IsAny<CancellationToken>())
            .ThrowsAsync(new HttpRequestException("Network error"));

        // Act
        var (success, content, error) = await _service.FetchRSSFeed(url);

        // Assert
        success.Should().BeFalse();
        content.Should().BeNull();
        error.Should().Contain("Network error");
    }

    [Fact]
    public async Task FetchRSSFeed_WithTimeout_ShouldReturnTimeoutError()
    {
        // Arrange
        var url = "https://example.com/feed.xml";
        _mockHttpMessageHandler.Protected()
            .Setup<Task<HttpResponseMessage>>(
                "SendAsync",
                ItExpr.IsAny<HttpRequestMessage>(),
                ItExpr.IsAny<CancellationToken>())
            .ThrowsAsync(new TaskCanceledException("Request timeout"));

        // Act
        var (success, content, error) = await _service.FetchRSSFeed(url);

        // Assert
        success.Should().BeFalse();
        content.Should().BeNull();
        error.Should().Contain("timeout");
    }

    [Fact]
    public async Task FetchRSSFeed_ShouldSetCorrectHeaders()
    {
        // Arrange
        var url = "https://example.com/feed.xml";
        HttpRequestMessage capturedRequest = null!;
        
        _mockHttpMessageHandler.Protected()
            .Setup<Task<HttpResponseMessage>>(
                "SendAsync",
                ItExpr.IsAny<HttpRequestMessage>(),
                ItExpr.IsAny<CancellationToken>())
            .Callback<HttpRequestMessage, CancellationToken>((req, _) => capturedRequest = req)
            .ReturnsAsync(new HttpResponseMessage
            {
                StatusCode = HttpStatusCode.OK,
                Content = new StringContent("<rss></rss>")
            });

        // Act
        await _service.FetchRSSFeed(url);

        // Assert
        capturedRequest.Should().NotBeNull();
        capturedRequest.Headers.UserAgent.Should().NotBeEmpty();
        capturedRequest.Headers.Accept.Should().NotBeEmpty();
    }

    #endregion

    #region XML Validation Tests

    [Fact]
    public void ValidateXML_WithValidRSS20_ShouldReturnValid()
    {
        // Arrange
        var xmlPath = Path.Combine(_testDataPath, "valid-rss2.xml");
        var xmlContent = File.ReadAllText(xmlPath);

        // Act
        var (isValid, error) = _service.ValidateXML(xmlContent);

        // Assert
        isValid.Should().BeTrue();
        error.Should().BeNull();
    }

    [Fact]
    public void ValidateXML_WithValidAtom_ShouldReturnValid()
    {
        // Arrange
        var xmlPath = Path.Combine(_testDataPath, "valid-atom.xml");
        var xmlContent = File.ReadAllText(xmlPath);

        // Act
        var (isValid, error) = _service.ValidateXML(xmlContent);

        // Assert
        isValid.Should().BeTrue();
        error.Should().BeNull();
    }

    [Fact]
    public void ValidateXML_WithMalformedXML_ShouldReturnInvalid()
    {
        // Arrange
        var xmlPath = Path.Combine(_testDataPath, "malformed.xml");
        var xmlContent = File.ReadAllText(xmlPath);

        // Act
        var (isValid, error) = _service.ValidateXML(xmlContent);

        // Assert
        isValid.Should().BeFalse();
        error.Should().Contain("XML");
    }

    [Theory]
    [InlineData("<html><body>Not RSS</body></html>")]
    [InlineData("<data><item>Wrong format</item></data>")]
    [InlineData("<xml><random>structure</random></xml>")]
    public void ValidateXML_WithNonRSSXML_ShouldReturnInvalid(string xmlContent)
    {
        // Act
        var (isValid, error) = _service.ValidateXML(xmlContent);

        // Assert
        isValid.Should().BeFalse();
        error.Should().Contain("RSS or Atom");
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData(null)]
    public void ValidateXML_WithEmptyContent_ShouldReturnInvalid(string? xmlContent)
    {
        // Act
        var (isValid, error) = _service.ValidateXML(xmlContent!);

        // Assert
        isValid.Should().BeFalse();
        error.Should().NotBeNullOrEmpty();
    }

    [Fact]
    public void ValidateXML_WithBOM_ShouldHandleCorrectly()
    {
        // Arrange - BOM character before XML declaration
        var xmlWithBom = "\uFEFF<?xml version=\"1.0\"?><rss version=\"2.0\"><channel><title>Test</title></channel></rss>";

        // Act
        var (isValid, error) = _service.ValidateXML(xmlWithBom);

        // Assert - Parser doesn't strip BOM, so this will fail XML parsing
        isValid.Should().BeFalse();
        error.Should().NotBeNullOrEmpty();
    }

    #endregion

    #region RSS Parsing Tests

    [Fact]
    public async Task ParseRSSFeed_WithValidRSS20_ShouldParseCorrectly()
    {
        // Arrange
        var xmlPath = Path.Combine(_testDataPath, "valid-rss2.xml");
        var xmlContent = await File.ReadAllTextAsync(xmlPath);

        // Act
        var (success, feed, error) = _service.ParseRSSFeed(xmlContent);

        // Assert
        success.Should().BeTrue();
        error.Should().BeNull();
        feed.Should().NotBeNull();
        feed!.Title.Should().Be("Test RSS Feed");
        feed.Link.Should().Be("https://example.com/feed");
        feed.Description.Should().Be("A test RSS feed for unit testing");
        feed.Language.Should().Be("en-us");
        feed.Copyright.Should().Contain("Copyright 2025");
        feed.Items.Should().HaveCount(2);
    }

    [Fact]
    public async Task ParseRSSFeed_WithValidAtom_ShouldParseCorrectly()
    {
        // Arrange
        var xmlPath = Path.Combine(_testDataPath, "valid-atom.xml");
        var xmlContent = await File.ReadAllTextAsync(xmlPath);

        // Act
        var (success, feed, error) = _service.ParseRSSFeed(xmlContent);

        // Assert
        success.Should().BeTrue();
        error.Should().BeNull();
        feed.Should().NotBeNull();
        feed!.Title.Should().Be("Test Atom Feed");
        // Atom links without rel="alternate" are not extracted by the parser
        feed.Link.Should().BeEmpty();
        feed.Description.Should().Be("A test Atom feed for unit testing");
        feed.Items.Should().HaveCount(2);
    }

    [Fact]
    public async Task ParseRSSFeed_WithSpecialCharacters_ShouldHandleCorrectly()
    {
        // Arrange
        var xmlPath = Path.Combine(_testDataPath, "special-characters.xml");
        var xmlContent = await File.ReadAllTextAsync(xmlPath);

        // Act
        var (success, feed, error) = _service.ParseRSSFeed(xmlContent);

        // Assert
        success.Should().BeTrue();
        error.Should().BeNull();
        feed.Should().NotBeNull();
        feed!.Title.Should().Contain("©").And.Contain("™").And.Contain("\"");
        feed.Items.Should().HaveCount(2);
        feed.Items[0].Title.Should().Contain("\"").And.Contain("—");
        feed.Items[0].Description.Should().Contain("©").And.Contain("•");
    }

    [Fact]
    public async Task ParseRSSFeed_WithMinimalData_ShouldParseCorrectly()
    {
        // Arrange
        var xmlPath = Path.Combine(_testDataPath, "minimal-rss.xml");
        var xmlContent = await File.ReadAllTextAsync(xmlPath);

        // Act
        var (success, feed, error) = _service.ParseRSSFeed(xmlContent);

        // Assert
        success.Should().BeTrue();
        error.Should().BeNull();
        feed.Should().NotBeNull();
        feed!.Items.Should().HaveCount(1);
        feed.Items[0].Title.Should().Be("Minimal Item");
        feed.Items[0].Link.Should().BeNullOrEmpty();
        feed.Items[0].PubDate.Should().BeNullOrEmpty();
    }

    [Fact]
    public async Task ParseRSSFeed_WithEmptyItems_ShouldReturnEmptyList()
    {
        // Arrange
        var xmlPath = Path.Combine(_testDataPath, "empty-items.xml");
        var xmlContent = await File.ReadAllTextAsync(xmlPath);

        // Act
        var (success, feed, error) = _service.ParseRSSFeed(xmlContent);

        // Assert - Parser requires at least one item, so this should fail
        success.Should().BeFalse();
        error.Should().Contain("no items");
    }

    [Fact]
    public async Task ParseRSSFeed_ShouldParseItemsWithAllFields()
    {
        // Arrange
        var xmlPath = Path.Combine(_testDataPath, "valid-rss2.xml");
        var xmlContent = await File.ReadAllTextAsync(xmlPath);

        // Act
        var (success, feed, error) = _service.ParseRSSFeed(xmlContent);

        // Assert
        success.Should().BeTrue();
        var firstItem = feed!.Items[0];
        firstItem.Title.Should().Be("First Test Article");
        firstItem.Link.Should().Be("https://example.com/article1");
        firstItem.Description.Should().NotBeNullOrEmpty();
        firstItem.PubDate.Should().NotBeNullOrEmpty();
        firstItem.Guid.Should().Be("https://example.com/article1");
        firstItem.Author.Should().Be("John Doe");
        firstItem.Category.Should().Contain("Technology").And.Contain("Programming");
        firstItem.Content.Should().Contain("HTML");
    }

    [Fact]
    public async Task ParseRSSFeed_ShouldParseEnclosure()
    {
        // Arrange
        var xmlPath = Path.Combine(_testDataPath, "valid-rss2.xml");
        var xmlContent = await File.ReadAllTextAsync(xmlPath);

        // Act
        var (success, feed, error) = _service.ParseRSSFeed(xmlContent);

        // Assert
        success.Should().BeTrue();
        var itemWithEnclosure = feed!.Items[1];
        itemWithEnclosure.Enclosure.Should().NotBeNull();
        itemWithEnclosure.Enclosure!.Url.Should().Be("https://example.com/media/audio.mp3");
        itemWithEnclosure.Enclosure.Type.Should().Be("audio/mpeg");
        itemWithEnclosure.Enclosure.Length.Should().Be("12345678");
    }

    [Fact]
    public async Task ParseRSSFeed_ShouldGenerateUniqueIds()
    {
        // Arrange
        var xmlPath = Path.Combine(_testDataPath, "valid-rss2.xml");
        var xmlContent = await File.ReadAllTextAsync(xmlPath);

        // Act
        var (success, feed, error) = _service.ParseRSSFeed(xmlContent);

        // Assert
        success.Should().BeTrue();
        feed!.Items.Should().OnlyHaveUniqueItems(item => item.Id);
        feed.Items.Should().AllSatisfy(item => item.Id.Should().NotBeNullOrEmpty());
    }

    [Fact]
    public void ParseRSSFeed_WithMalformedXML_ShouldReturnError()
    {
        // Arrange
        var malformedXml = "<rss><channel><title>Unclosed tag</channel>";

        // Act
        var (success, feed, error) = _service.ParseRSSFeed(malformedXml);

        // Assert
        success.Should().BeFalse();
        feed.Should().BeNull();
        error.Should().NotBeNullOrEmpty();
    }

    #endregion

    #region Edge Cases and Performance Tests

    [Fact]
    public void ParseRSSFeed_WithLargeNumberOfItems_ShouldHandleEfficiently()
    {
        // Arrange
        var largeXml = GenerateLargeRSSFeed(100);

        // Act
        var stopwatch = System.Diagnostics.Stopwatch.StartNew();
        var (success, feed, error) = _service.ParseRSSFeed(largeXml);
        stopwatch.Stop();

        // Assert
        success.Should().BeTrue();
        feed.Should().NotBeNull();
        feed!.Items.Should().HaveCount(100);
        stopwatch.ElapsedMilliseconds.Should().BeLessThan(1000); // Should complete within 1 second
    }

    [Fact]
    public void ParseRSSFeed_WithVeryLongText_ShouldHandleCorrectly()
    {
        // Arrange
        var longText = new string('A', 10000);
        var xml = $@"<?xml version=""1.0""?>
<rss version=""2.0"">
  <channel>
    <title>Test</title>
    <link>https://example.com</link>
    <description>Test</description>
    <item>
      <title>Test Item</title>
      <description>{longText}</description>
    </item>
  </channel>
</rss>";

        // Act
        var (success, feed, error) = _service.ParseRSSFeed(xml);

        // Assert
        success.Should().BeTrue();
        feed!.Items[0].Description.Should().HaveLength(10000);
    }

    [Theory]
    [InlineData("<?xml version=\"1.0\" encoding=\"UTF-8\"?>")]
    [InlineData("<?xml version=\"1.0\" encoding=\"ISO-8859-1\"?>")]
    [InlineData("<?xml version=\"1.0\" encoding=\"UTF-16\"?>")]
    public void ParseRSSFeed_WithDifferentEncodings_ShouldHandleCorrectly(string xmlDeclaration)
    {
        // Arrange
        var xml = $@"{xmlDeclaration}
<rss version=""2.0"">
  <channel>
    <title>Test</title>
    <link>https://example.com</link>
    <description>Test</description>
    <item>
      <title>Item</title>
      <description>Description</description>
    </item>
  </channel>
</rss>";

        // Act
        var (success, feed, error) = _service.ParseRSSFeed(xml);

        // Assert
        success.Should().BeTrue();
        feed.Should().NotBeNull();
    }

    [Fact]
    public void ParseRSSFeed_WithCDATA_ShouldPreserveContent()
    {
        // Arrange
        var xml = @"<?xml version=""1.0""?>
<rss version=""2.0"">
  <channel>
    <title>Test</title>
    <link>https://example.com</link>
    <description>Test</description>
    <item>
      <title>Test Item</title>
      <description><![CDATA[<p>HTML content with <strong>tags</strong></p>]]></description>
    </item>
  </channel>
</rss>";

        // Act
        var (success, feed, error) = _service.ParseRSSFeed(xml);

        // Assert
        success.Should().BeTrue();
        // Parser strips HTML tags from description, so check for text content only
        feed!.Items[0].Description.Should().Contain("HTML content").And.Contain("tags");
        feed.Items[0].Description.Should().NotContain("<p>").And.NotContain("<strong>");
    }

    [Fact]
    public void ParseRSSFeed_WithContentEncoded_ShouldParseContent()
    {
        // Arrange
        var xml = @"<?xml version=""1.0""?>
<rss version=""2.0"" xmlns:content=""http://purl.org/rss/1.0/modules/content/"">
  <channel>
    <title>Test</title>
    <link>https://example.com</link>
    <description>Test</description>
    <item>
      <title>Test Item</title>
      <description>Short description</description>
      <content:encoded><![CDATA[<p>Full HTML content</p>]]></content:encoded>
    </item>
  </channel>
</rss>";

        // Act
        var (success, feed, error) = _service.ParseRSSFeed(xml);

        // Assert
        success.Should().BeTrue();
        feed!.Items[0].Content.Should().Contain("<p>Full HTML content</p>");
    }

    [Fact]
    public void ParseRSSFeed_WithDcCreator_ShouldParseAuthor()
    {
        // Arrange
        var xml = @"<?xml version=""1.0""?>
<rss version=""2.0"" xmlns:dc=""http://purl.org/dc/elements/1.1/"">
  <channel>
    <title>Test</title>
    <link>https://example.com</link>
    <description>Test</description>
    <item>
      <title>Test Item</title>
      <description>Description</description>
      <dc:creator>John Doe</dc:creator>
    </item>
  </channel>
</rss>";

        // Act
        var (success, feed, error) = _service.ParseRSSFeed(xml);

        // Assert
        success.Should().BeTrue();
        feed!.Items[0].Author.Should().Be("John Doe");
    }

    [Fact]
    public void ParseRSSFeed_WithEnclosureMissingLength_ShouldParseCorrectly()
    {
        // Arrange
        var xml = @"<?xml version=""1.0""?>
<rss version=""2.0"">
  <channel>
    <title>Test</title>
    <link>https://example.com</link>
    <description>Test</description>
    <item>
      <title>Test Item</title>
      <description>Description</description>
      <enclosure url=""https://example.com/audio.mp3"" type=""audio/mpeg"" />
    </item>
  </channel>
</rss>";

        // Act
        var (success, feed, error) = _service.ParseRSSFeed(xml);

        // Assert
        success.Should().BeTrue();
        feed!.Items[0].Enclosure.Should().NotBeNull();
        feed.Items[0].Enclosure!.Url.Should().Be("https://example.com/audio.mp3");
        feed.Items[0].Enclosure!.Type.Should().Be("audio/mpeg");
        feed.Items[0].Enclosure!.Length.Should().BeNull();
    }

    [Fact]
    public void ParseRSSFeed_WithPublishedDate_ShouldUsePubDate()
    {
        // Arrange
        var xml = @"<?xml version=""1.0""?>
<rss version=""2.0"">
  <channel>
    <title>Test</title>
    <link>https://example.com</link>
    <description>Test</description>
    <item>
      <title>Test Item</title>
      <description>Description</description>
      <published>2025-12-13T10:00:00Z</published>
    </item>
  </channel>
</rss>";

        // Act
        var (success, feed, error) = _service.ParseRSSFeed(xml);

        // Assert
        success.Should().BeTrue();
        feed!.Items[0].PubDate.Should().Be("2025-12-13T10:00:00Z");
    }

    [Fact]
    public void ParseAtom_WithDefaultLink_ShouldHandleCorrectly()
    {
        // Arrange - Atom with link that has no rel attribute
        var xml = @"<?xml version=""1.0""?>
<feed xmlns=""http://www.w3.org/2005/Atom"">
  <title>Test Atom Feed</title>
  <id>https://example.com/feed</id>
  <updated>2025-12-13T12:00:00Z</updated>
  <entry>
    <title>Test Entry</title>
    <id>https://example.com/entry1</id>
    <link href=""https://example.com/entry1"" />
    <updated>2025-12-13T10:00:00Z</updated>
    <summary>Test summary</summary>
  </entry>
</feed>";

        // Act
        var (success, feed, error) = _service.ParseRSSFeed(xml);

        // Assert
        success.Should().BeTrue();
        feed!.Items.Should().HaveCount(1);
        feed.Items[0].Link.Should().BeEmpty(); // No rel="alternate"
    }

    [Fact]
    public void ParseAtom_WithPublishedDate_ShouldUsePubDate()
    {
        // Arrange
        var xml = @"<?xml version=""1.0""?>
<feed xmlns=""http://www.w3.org/2005/Atom"">
  <title>Test Atom Feed</title>
  <id>https://example.com/feed</id>
  <updated>2025-12-13T12:00:00Z</updated>
  <entry>
    <title>Test Entry</title>
    <id>https://example.com/entry1</id>
    <published>2025-12-13T09:00:00Z</published>
    <summary>Test summary</summary>
  </entry>
</feed>";

        // Act
        var (success, feed, error) = _service.ParseRSSFeed(xml);

        // Assert
        success.Should().BeTrue();
        feed!.Items[0].PubDate.Should().Be("2025-12-13T09:00:00Z");
    }

    [Fact]
    public async Task FetchRSSFeed_WithUnexpectedException_ShouldReturnError()
    {
        // Arrange
        var url = "https://example.com/feed.xml";
        _mockHttpMessageHandler.Protected()
            .Setup<Task<HttpResponseMessage>>(
                "SendAsync",
                ItExpr.IsAny<HttpRequestMessage>(),
                ItExpr.IsAny<CancellationToken>())
            .ThrowsAsync(new InvalidOperationException("Unexpected error"));

        // Act
        var (success, content, error) = await _service.FetchRSSFeed(url);

        // Assert
        success.Should().BeFalse();
        error.Should().Contain("Unexpected error");
    }

    [Fact]
    public void ValidateXML_WithUnexpectedException_ShouldReturnError()
    {
        // Arrange - Create a situation that causes an unexpected exception
        string? nullXml = null;

        // Act
        var (isValid, error) = _service.ValidateXML(nullXml!);

        // Assert
        isValid.Should().BeFalse();
        error.Should().NotBeNullOrEmpty();
    }

    [Fact]
    public void ValidateXML_WithRSSMissingChannel_ShouldReturnInvalid()
    {
        // Arrange
        var xml = @"<?xml version=""1.0""?>
<rss version=""2.0"">
</rss>";

        // Act
        var (isValid, error) = _service.ValidateXML(xml);

        // Assert
        isValid.Should().BeFalse();
        error.Should().Contain("missing channel element");
    }

    [Fact]
    public void ValidateXML_WithAtomMissingId_ShouldReturnInvalid()
    {
        // Arrange
        var xml = @"<?xml version=""1.0""?>
<feed xmlns=""http://www.w3.org/2005/Atom"">
  <title>Test Feed</title>
</feed>";

        // Act
        var (isValid, error) = _service.ValidateXML(xml);

        // Assert
        isValid.Should().BeFalse();
        error.Should().Contain("missing required elements");
    }

    [Fact]
    public void ParseRSSFeed_WithNoRootElement_ShouldReturnError()
    {
        // Arrange - This shouldn't happen in practice but tests the null check
        var xml = @"<?xml version=""1.0""?>";

        // Act
        var (success, feed, error) = _service.ParseRSSFeed(xml);

        // Assert
        success.Should().BeFalse();
        error.Should().NotBeNullOrEmpty();
    }

    [Fact]
    public void ParseRSSFeed_WithUnsupportedFormat_ShouldReturnError()
    {
        // Arrange
        var xml = @"<?xml version=""1.0""?>
<soap:Envelope xmlns:soap=""http://schemas.xmlsoap.org/soap/envelope/"">
  <soap:Body>
    <test>Not RSS or Atom</test>
  </soap:Body>
</soap:Envelope>";

        // Act
        var (success, feed, error) = _service.ParseRSSFeed(xml);

        // Assert
        success.Should().BeFalse();
        error.Should().Contain("Unsupported feed format");
    }

    #endregion

    #region Helper Methods

    private void SetupHttpResponse(HttpStatusCode statusCode, string content)
    {
        _mockHttpMessageHandler.Protected()
            .Setup<Task<HttpResponseMessage>>(
                "SendAsync",
                ItExpr.IsAny<HttpRequestMessage>(),
                ItExpr.IsAny<CancellationToken>())
            .ReturnsAsync(new HttpResponseMessage
            {
                StatusCode = statusCode,
                Content = new StringContent(content, Encoding.UTF8, "application/xml")
            });
    }

    private string GenerateLargeRSSFeed(int itemCount)
    {
        var sb = new StringBuilder();
        sb.AppendLine("<?xml version=\"1.0\" encoding=\"UTF-8\"?>");
        sb.AppendLine("<rss version=\"2.0\">");
        sb.AppendLine("  <channel>");
        sb.AppendLine("    <title>Large Feed</title>");
        sb.AppendLine("    <link>https://example.com</link>");
        sb.AppendLine("    <description>Performance test feed</description>");

        for (int i = 1; i <= itemCount; i++)
        {
            sb.AppendLine("    <item>");
            sb.AppendLine($"      <title>Item {i}</title>");
            sb.AppendLine($"      <link>https://example.com/item{i}</link>");
            sb.AppendLine($"      <description>Description for item {i}</description>");
            sb.AppendLine($"      <pubDate>Fri, 13 Dec 2025 {i % 24:D2}:00:00 GMT</pubDate>");
            sb.AppendLine("    </item>");
        }

        sb.AppendLine("  </channel>");
        sb.AppendLine("</rss>");
        return sb.ToString();
    }

    #endregion
}
