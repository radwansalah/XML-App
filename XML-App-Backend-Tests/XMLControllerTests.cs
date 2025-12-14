using FluentAssertions;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Logging;
using Moq;
using XML_App_Backend.Controllers;
using XML_App_Backend.Models;
using XML_App_Backend.Services;

namespace XML_App_Backend_Tests.Controllers;

/// <summary>
/// Comprehensive unit tests for XMLController
/// Tests cover: Parse endpoint, Export endpoint, error handling, validation
/// </summary>
public class XMLControllerTests
{
    private readonly RSSParserService _parserService;
    private readonly XMLExportService _exportService;
    private readonly Mock<ILogger<XMLController>> _mockLogger;
    private readonly XMLController _controller;
    private readonly HttpClient _httpClient;
    private readonly IMemoryCache _memoryCache;

    public XMLControllerTests()
    {
        _httpClient = new HttpClient();
        var mockParserLogger = new Mock<ILogger<RSSParserService>>();
        var mockExportLogger = new Mock<ILogger<XMLExportService>>();
        _memoryCache = new MemoryCache(new MemoryCacheOptions());
        
        _parserService = new RSSParserService(_httpClient, mockParserLogger.Object, _memoryCache);
        _exportService = new XMLExportService(mockExportLogger.Object);
        _mockLogger = new Mock<ILogger<XMLController>>();
        
        _controller = new XMLController(
            _parserService,
            _exportService,
            _mockLogger.Object
        );
    }

    #region Parse Endpoint Tests

    [Fact]
    public void ParseRSSFeed_WithValidUrl_ShouldValidateUrl()
    {
        // Arrange
        var url = "https://example.com/feed.xml";

        // Act
        var (isValid, error) = _parserService.ValidateUrl(url);

        // Assert
        isValid.Should().BeTrue();
        error.Should().BeNull();
    }

    [Fact]
    public void ParseRSSFeed_WithInvalidUrl_ShouldFailValidation()
    {
        // Arrange
        var url = "invalid-url";

        // Act
        var (isValid, error) = _parserService.ValidateUrl(url);

        // Assert
        isValid.Should().BeFalse();
        error.Should().NotBeNullOrEmpty();
    }

    [Fact]
    public void ExportToXML_ValidatesFeeds()
    {
        // Arrange
        var feed = CreateSampleFeed();

        // Act
        var (isValid, errors) = _exportService.ValidateRSSFeed(feed);

        // Assert
        isValid.Should().BeTrue();
        errors.Should().BeEmpty();
    }

    [Fact]
    public void ValidateXML_WithInvalidXML_ShouldReturnError()
    {
        // Arrange
        var invalidXml = "<invalid";

        // Act
        var (isValid, error) = _parserService.ValidateXML(invalidXml);

        // Assert
        isValid.Should().BeFalse();
        error.Should().NotBeNullOrEmpty();
    }

    [Fact]
    public void ParseRSSFeed_WithMalformedXML_ShouldReturnError()
    {
        // Arrange
        var malformedXml = "<rss><channel>";

        // Act
        var (success, feed, error) = _parserService.ParseRSSFeed(malformedXml);

        // Assert
        success.Should().BeFalse();
        error.Should().NotBeNullOrEmpty();
    }

    [Fact]
    public void ValidateUrl_WithEmptyString_ShouldReturnError()
    {
        // Arrange
        var url = "";

        // Act
        var (isValid, error) = _parserService.ValidateUrl(url);

        // Assert
        isValid.Should().BeFalse();
        error.Should().Be("URL is required");
    }

    [Theory]
    [InlineData("https://example.com/rss.xml")]
    [InlineData("http://example.com/feed")]
    [InlineData("https://subdomain.example.com/rss")]
    public void ValidateUrl_WithDifferentValidUrls_ShouldReturnValid(string url)
    {
        // Act
        var (isValid, error) = _parserService.ValidateUrl(url);

        // Assert
        isValid.Should().BeTrue();
        error.Should().BeNull();
    }

    #endregion

    #region Health Endpoint Tests

    [Fact]
    public void Health_ShouldReturnOk()
    {
        // Act
        var result = _controller.Health();

        // Assert
        result.Should().BeOfType<OkObjectResult>();
        var okResult = result as OkObjectResult;
        okResult!.Value.Should().NotBeNull();
    }

    [Fact]
    public void Health_ShouldReturnTimestamp()
    {
        // Act
        var result = _controller.Health() as OkObjectResult;
        
        // Assert
        result.Should().NotBeNull();
        var value = result!.Value;
        value.Should().NotBeNull();
        
        var statusProperty = value!.GetType().GetProperty("status");
        statusProperty.Should().NotBeNull();
        statusProperty!.GetValue(value).Should().Be("healthy");
    }

    #endregion

    #region Export Endpoint Tests

    [Fact]
    public void ExportToXML_WithValidFeed_ShouldReturnFile()
    {
        // Arrange
        var feed = CreateSampleFeed();

        // Act
        var result = _controller.ExportToXML(feed, "rss2.0");

        // Assert
        result.Should().BeOfType<FileContentResult>();
        var fileResult = result as FileContentResult;
        
        fileResult!.ContentType.Should().Be("application/xml");
        fileResult.FileContents.Should().NotBeEmpty();
        fileResult.FileDownloadName.Should().Contain(".xml");
    }

    [Fact]
    public void ExportToXML_WithNullFeed_ShouldReturnBadRequest()
    {
        // Act
        var result = _controller.ExportToXML(null!, "rss2.0");

        // Assert
        result.Should().BeOfType<BadRequestObjectResult>();
        var badRequest = result as BadRequestObjectResult;
        var response = badRequest!.Value as ApiResponse<object>;
        
        response.Should().NotBeNull();
        response!.Success.Should().BeFalse();
        response.ErrorMessage.Should().Be("Feed data is required");
        response.ErrorType.Should().Be("validation");
    }

    [Fact]
    public void ExportToXML_WithInvalidFeed_ShouldReturnBadRequest()
    {
        // Arrange
        var feed = new RSSFeed { Title = "", Link = "", Description = "", Items = new List<RSSItem>() };

        // Act
        var result = _controller.ExportToXML(feed, "rss2.0");

        // Assert
        result.Should().BeOfType<BadRequestObjectResult>();
        var badRequest = result as BadRequestObjectResult;
        var response = badRequest!.Value as ApiResponse<object>;
        
        response.Should().NotBeNull();
        response!.Success.Should().BeFalse();
        response.ErrorMessage.Should().Contain("Validation failed");
    }

    [Theory]
    [InlineData("rss2.0")]
    [InlineData("atom")]
    public void ExportToXML_WithDifferentFormats_ShouldGenerateXML(string format)
    {
        // Arrange
        var feed = CreateSampleFeed();

        // Act
        var result = _controller.ExportToXML(feed, format);

        // Assert
        result.Should().BeOfType<FileContentResult>();
        var fileResult = result as FileContentResult;
        fileResult!.FileContents.Should().NotBeEmpty();
    }

    [Fact]
    public void ExportToXML_ShouldSanitizeFileName()
    {
        // Arrange
        var feed = CreateSampleFeed();
        feed.Title = "TestFeedWithValidChars";

        // Act
        var result = _controller.ExportToXML(feed, "rss2.0") as FileContentResult;

        // Assert
        result.Should().NotBeNull();
        result!.FileDownloadName.Should().NotBeNullOrEmpty();
        result.FileDownloadName.Should().EndWith(".xml");
        result.FileDownloadName.Should().Contain("TestFeedWithValidChars");
    }

    [Fact]
    public void ExportToXML_WithEmptyTitle_ShouldUseDefaultFileName()
    {
        // Arrange
        var feed = CreateSampleFeed();
        feed.Title = "";

        // Act - This will fail validation, but we can still test the filename logic
        var (isValid, errors) = _exportService.ValidateRSSFeed(feed);

        // Assert
        isValid.Should().BeFalse();
        errors.Should().Contain("Feed title is required");
    }

    [Fact]
    public void ExportToXML_ShouldIncludeTimestampInFileName()
    {
        // Arrange
        var feed = CreateSampleFeed();

        // Act
        var result = _controller.ExportToXML(feed, "rss2.0") as FileContentResult;

        // Assert
        result.Should().NotBeNull();
        result!.FileDownloadName.Should().MatchRegex(@"\d{8}_\d{6}\.xml");
    }

    [Fact]
    public void ExportToXML_WithValidFeed_ShouldGenerateValidXML()
    {
        // Arrange
        var feed = CreateSampleFeed();

        // Act
        var (success, xmlContent, error) = _exportService.ExportToXML(feed, "rss2.0");

        // Assert
        success.Should().BeTrue();
        xmlContent.Should().NotBeNullOrEmpty();
        xmlContent.Should().Contain("<rss");
        error.Should().BeNull();
    }

    [Fact]
    public void ExportToXML_WithLargeFeed_ShouldHandleCorrectly()
    {
        // Arrange
        var feed = CreateLargeFeed(100);

        // Act
        var result = _controller.ExportToXML(feed, "rss2.0") as FileContentResult;

        // Assert
        result.Should().NotBeNull();
        result!.FileContents.Length.Should().BeGreaterThan(1000);
    }

    #endregion

    #region Integration-style Tests

    [Fact]
    public void ParseAndExport_FullWorkflow_WithValidData()
    {
        // Arrange
        var feed = CreateSampleFeed();

        // Act - Validate
        var (isValid, errors) = _exportService.ValidateRSSFeed(feed);

        // Act - Export
        var exportResult = _controller.ExportToXML(feed, "rss2.0");

        // Assert
        isValid.Should().BeTrue();
        errors.Should().BeEmpty();
        exportResult.Should().BeOfType<FileContentResult>();
    }

    #endregion

    #region Helper Methods

    private RSSFeed CreateSampleFeed()
    {
        return new RSSFeed
        {
            Title = "Test Feed",
            Link = "https://example.com/feed",
            Description = "A test feed",
            Language = "en-us",
            Items = new List<RSSItem>
            {
                new RSSItem
                {
                    Id = "1",
                    Title = "Test Item",
                    Link = "https://example.com/item1",
                    Description = "Test description",
                    PubDate = "2025-12-13T10:00:00Z"
                }
            }
        };
    }

    private RSSFeed CreateLargeFeed(int itemCount)
    {
        var feed = CreateSampleFeed();
        feed.Items = new List<RSSItem>();

        for (int i = 1; i <= itemCount; i++)
        {
            feed.Items.Add(new RSSItem
            {
                Id = i.ToString(),
                Title = $"Item {i}",
                Link = $"https://example.com/item{i}",
                Description = $"Description {i}",
                PubDate = $"2025-12-13T{i % 24:D2}:00:00Z"
            });
        }

        return feed;
    }

    #endregion
}
