using FluentAssertions;
using Microsoft.Extensions.Logging;
using Moq;
using System.Xml.Linq;
using XML_App_Backend.Models;
using XML_App_Backend.Services;

namespace XML_App_Backend_Tests.Services;

/// <summary>
/// Comprehensive unit tests for XMLExportService
/// Tests cover: Validation, RSS 2.0 export, Atom export, sanitization, error handling
/// </summary>
public class XMLExportServiceTests
{
    private readonly Mock<ILogger<XMLExportService>> _mockLogger;
    private readonly XMLExportService _service;

    public XMLExportServiceTests()
    {
        _mockLogger = new Mock<ILogger<XMLExportService>>();
        _service = new XMLExportService(_mockLogger.Object);
    }

    #region Feed Validation Tests

    [Fact]
    public void ValidateRSSFeed_WithValidFeed_ShouldReturnValid()
    {
        // Arrange
        var feed = CreateValidFeed();

        // Act
        var (isValid, errors) = _service.ValidateRSSFeed(feed);

        // Assert
        errors.Should().BeEmpty($"Validation errors: {string.Join("; ", errors)}");
        isValid.Should().BeTrue();
    }

    [Fact]
    public void ValidateRSSFeed_WithMissingTitle_ShouldReturnInvalid()
    {
        // Arrange
        var feed = CreateValidFeed();
        feed.Title = "";

        // Act
        var (isValid, errors) = _service.ValidateRSSFeed(feed);

        // Assert
        isValid.Should().BeFalse();
        errors.Should().Contain("Feed title is required");
    }

    [Fact]
    public void ValidateRSSFeed_WithMissingLink_ShouldReturnValid()
    {
        // Arrange
        var feed = CreateValidFeed();
        feed.Link = null;

        // Act
        var (isValid, errors) = _service.ValidateRSSFeed(feed);

        // Assert
        isValid.Should().BeTrue();
        errors.Should().BeEmpty();
    }

    [Theory]
    [InlineData("not-a-url")]
    [InlineData("ftp://example.com")]
    [InlineData("file:///path")]
    public void ValidateRSSFeed_WithInvalidLink_ShouldReturnInvalid(string invalidLink)
    {
        // Arrange
        var feed = CreateValidFeed();
        feed.Link = invalidLink;

        // Act
        var (isValid, errors) = _service.ValidateRSSFeed(feed);

        // Assert
        isValid.Should().BeFalse();
        errors.Should().Contain("Feed link must be a valid HTTP/HTTPS URL");
    }

    [Fact]
    public void ValidateRSSFeed_WithNoItems_ShouldReturnInvalid()
    {
        // Arrange
        var feed = CreateValidFeed();
        feed.Items = new List<RSSItem>();

        // Act
        var (isValid, errors) = _service.ValidateRSSFeed(feed);

        // Assert
        isValid.Should().BeFalse();
        errors.Should().Contain("Feed must contain at least one item");
    }

    [Fact]
    public void ValidateRSSFeed_WithNullItems_ShouldReturnInvalid()
    {
        // Arrange
        var feed = CreateValidFeed();
        feed.Items = null!;

        // Act
        var (isValid, errors) = _service.ValidateRSSFeed(feed);

        // Assert
        isValid.Should().BeFalse();
        errors.Should().Contain("Feed must contain at least one item");
    }

    #endregion

    #region Item Validation Tests

    [Fact]
    public void ValidateRSSFeed_WithItemMissingTitle_ShouldReturnInvalid()
    {
        // Arrange
        var feed = CreateValidFeed();
        feed.Items[0].Title = "";

        // Act
        var (isValid, errors) = _service.ValidateRSSFeed(feed);

        // Assert
        isValid.Should().BeFalse();
        errors.Should().Contain(e => e.Contains("Item 1") && e.Contains("Title is required"));
    }

    [Theory]
    [InlineData("not-a-url")]
    [InlineData("ftp://invalid.com")]
    public void ValidateRSSFeed_WithInvalidItemLink_ShouldReturnInvalid(string invalidLink)
    {
        // Arrange
        var feed = CreateValidFeed();
        feed.Items[0].Link = invalidLink;

        // Act
        var (isValid, errors) = _service.ValidateRSSFeed(feed);

        // Assert
        isValid.Should().BeFalse();
        errors.Should().Contain(e => e.Contains("Item 1") && e.Contains("Link must be a valid HTTP/HTTPS URL"));
    }

    [Theory]
    [InlineData("not-a-date")]
    [InlineData("2025-13-45")]
    [InlineData("invalid")]
    public void ValidateRSSFeed_WithInvalidPubDate_ShouldReturnInvalid(string invalidDate)
    {
        // Arrange
        var feed = CreateValidFeed();
        feed.Items[0].PubDate = invalidDate;

        // Act
        var (isValid, errors) = _service.ValidateRSSFeed(feed);

        // Assert
        isValid.Should().BeFalse();
        errors.Should().Contain(e => e.Contains("Item 1") && e.Contains("PubDate must be a valid date format"));
    }

    [Fact]
    public void ValidateRSSFeed_WithEnclosureMissingUrl_ShouldReturnInvalid()
    {
        // Arrange
        var feed = CreateValidFeed();
        feed.Items[0].Enclosure = new RSSEnclosure
        {
            Url = "",
            Type = "audio/mpeg"
        };

        // Act
        var (isValid, errors) = _service.ValidateRSSFeed(feed);

        // Assert
        isValid.Should().BeFalse();
        errors.Should().Contain(e => e.Contains("Item 1") && e.Contains("Enclosure URL is required"));
    }

    [Fact]
    public void ValidateRSSFeed_WithEnclosureMissingType_ShouldReturnInvalid()
    {
        // Arrange
        var feed = CreateValidFeed();
        feed.Items[0].Enclosure = new RSSEnclosure
        {
            Url = "https://example.com/audio.mp3",
            Type = ""
        };

        // Act
        var (isValid, errors) = _service.ValidateRSSFeed(feed);

        // Assert
        isValid.Should().BeFalse();
        errors.Should().Contain(e => e.Contains("Item 1") && e.Contains("Enclosure type is required"));
    }

    [Fact]
    public void ValidateRSSFeed_WithMultipleErrors_ShouldReturnAllErrors()
    {
        // Arrange
        var feed = new RSSFeed
        {
            Title = "",
            Link = "invalid-url",
            Description = "",
            Items = new List<RSSItem>()
        };

        // Act
        var (isValid, errors) = _service.ValidateRSSFeed(feed);

        // Assert
        isValid.Should().BeFalse();
        errors.Should().HaveCountGreaterThan(1);
        errors.Should().Contain("Feed title is required");
        errors.Should().Contain("Feed link must be a valid HTTP/HTTPS URL");
    }

    #endregion

    #region RSS 2.0 Export Tests

    [Fact]
    public void ExportToXML_WithValidFeed_ShouldGenerateRSS20()
    {
        // Arrange
        var feed = CreateValidFeed();

        // Act
        var (success, xmlContent, error) = _service.ExportToXML(feed, "rss2.0");

        // Assert
        success.Should().BeTrue();
        error.Should().BeNull();
        xmlContent.Should().NotBeNullOrEmpty();
        
        // Verify XML structure
        var doc = XDocument.Parse(xmlContent!);
        doc.Root!.Name.LocalName.Should().Be("rss");
        doc.Root.Attribute("version")!.Value.Should().Be("2.0");
    }

    [Fact]
    public void ExportToXML_ShouldIncludeChannelElements()
    {
        // Arrange
        var feed = CreateValidFeed();

        // Act
        var (success, xmlContent, error) = _service.ExportToXML(feed, "rss2.0");

        // Assert
        var doc = XDocument.Parse(xmlContent!);
        var channel = doc.Root!.Element("channel")!;
        
        channel.Element("title")!.Value.Should().Be(feed.Title);
        channel.Element("link")!.Value.Should().Be(feed.Link);
        channel.Element("description")!.Value.Should().Be(feed.Description);
        channel.Element("language")!.Value.Should().Be(feed.Language);
        channel.Element("copyright")!.Value.Should().Be(feed.Copyright);
    }

    [Fact]
    public void ExportToXML_ShouldIncludeAllItems()
    {
        // Arrange
        var feed = CreateValidFeed();

        // Act
        var (success, xmlContent, error) = _service.ExportToXML(feed, "rss2.0");

        // Assert
        var doc = XDocument.Parse(xmlContent!);
        var items = doc.Root!.Element("channel")!.Elements("item").ToList();
        
        items.Should().HaveCount(feed.Items.Count);
    }

    [Fact]
    public void ExportToXML_ShouldIncludeItemDetails()
    {
        // Arrange
        var feed = CreateValidFeed();
        var expectedItem = feed.Items[0];

        // Act
        var (success, xmlContent, error) = _service.ExportToXML(feed, "rss2.0");

        // Assert
        var doc = XDocument.Parse(xmlContent!);
        var item = doc.Root!.Element("channel")!.Elements("item").First();
        
        item.Element("title")!.Value.Should().Be(expectedItem.Title);
        item.Element("link")!.Value.Should().Be(expectedItem.Link);
        item.Element("description")!.Value.Should().Be(expectedItem.Description);
        item.Element("pubDate")!.Value.Should().Be(expectedItem.PubDate);
    }

    [Fact]
    public void ExportToXML_ShouldIncludeNamespaces()
    {
        // Arrange
        var feed = CreateValidFeed();

        // Act
        var (success, xmlContent, error) = _service.ExportToXML(feed, "rss2.0");

        // Assert
        var doc = XDocument.Parse(xmlContent!);
        doc.Root!.Attributes()
            .Should().Contain(a => a.Name.LocalName == "content" || a.Name.LocalName == "dc");
    }

    [Fact]
    public void ExportToXML_ShouldHaveCorrectEncoding()
    {
        // Arrange
        var feed = CreateValidFeed();

        // Act
        var (success, xmlContent, error) = _service.ExportToXML(feed, "rss2.0");

        // Assert
        xmlContent.Should().Contain("encoding=\"utf-8\"");
    }

    [Fact]
    public void ExportToXML_WithEnclosure_ShouldIncludeEnclosureDetails()
    {
        // Arrange
        var feed = CreateValidFeed();
        feed.Items[0].Enclosure = new RSSEnclosure
        {
            Url = "https://example.com/media.mp3",
            Type = "audio/mpeg",
            Length = "12345"
        };

        // Act
        var (success, xmlContent, error) = _service.ExportToXML(feed, "rss2.0");

        // Assert
        var doc = XDocument.Parse(xmlContent!);
        var enclosure = doc.Root!.Element("channel")!.Elements("item").First().Element("enclosure")!;
        
        enclosure.Attribute("url")!.Value.Should().Be("https://example.com/media.mp3");
        enclosure.Attribute("type")!.Value.Should().Be("audio/mpeg");
        enclosure.Attribute("length")!.Value.Should().Be("12345");
    }

    [Fact]
    public void ExportToXML_WithCategories_ShouldIncludeAllCategories()
    {
        // Arrange
        var feed = CreateValidFeed();
        feed.Items[0].Category = new List<string> { "Tech", "Programming", "Web" };

        // Act
        var (success, xmlContent, error) = _service.ExportToXML(feed, "rss2.0");

        // Assert
        var doc = XDocument.Parse(xmlContent!);
        var categories = doc.Root!.Element("channel")!.Elements("item").First()
            .Elements("category").Select(c => c.Value).ToList();
        
        categories.Should().Contain("Tech");
        categories.Should().Contain("Programming");
        categories.Should().Contain("Web");
    }

    [Fact]
    public void ExportToXML_WithContent_ShouldIncludeEncodedContent()
    {
        // Arrange
        var feed = CreateValidFeed();
        feed.Items[0].Content = "<p>HTML content</p>";

        // Act
        var (success, xmlContent, error) = _service.ExportToXML(feed, "rss2.0");

        // Assert
        var doc = XDocument.Parse(xmlContent!);
        var contentNamespace = XNamespace.Get("http://purl.org/rss/1.0/modules/content/");
        var content = doc.Root!.Element("channel")!.Elements("item").First()
            .Element(contentNamespace + "encoded");
        
        content.Should().NotBeNull();
        content!.Value.Should().Contain("HTML content");
    }

    #endregion

    #region Atom Export Tests

    [Fact]
    public void ExportToXML_WithAtomFormat_ShouldGenerateAtomFeed()
    {
        // Arrange
        var feed = CreateValidFeed();

        // Act
        var (success, xmlContent, error) = _service.ExportToXML(feed, "atom");

        // Assert
        success.Should().BeTrue();
        xmlContent.Should().NotBeNullOrEmpty();
        
        var doc = XDocument.Parse(xmlContent!);
        doc.Root!.Name.LocalName.Should().Be("feed");
        doc.Root.Name.NamespaceName.Should().Be("http://www.w3.org/2005/Atom");
    }

    [Fact]
    public void ExportToXML_WithAtom_ShouldIncludeFeedElements()
    {
        // Arrange
        var feed = CreateValidFeed();

        // Act
        var (success, xmlContent, error) = _service.ExportToXML(feed, "atom");

        // Assert
        var doc = XDocument.Parse(xmlContent!);
        var ns = doc.Root!.Name.Namespace;
        
        doc.Root.Element(ns + "title")!.Value.Should().Be(feed.Title);
        doc.Root.Element(ns + "link")!.Attribute("href")!.Value.Should().Be(feed.Link);
        doc.Root.Element(ns + "subtitle")!.Value.Should().Be(feed.Description);
        doc.Root.Element(ns + "updated").Should().NotBeNull();
    }

    [Fact]
    public void ExportToXML_WithAtom_ShouldIncludeEntries()
    {
        // Arrange
        var feed = CreateValidFeed();

        // Act
        var (success, xmlContent, error) = _service.ExportToXML(feed, "atom");

        // Assert
        var doc = XDocument.Parse(xmlContent!);
        var ns = doc.Root!.Name.Namespace;
        var entries = doc.Root.Elements(ns + "entry").ToList();
        
        entries.Should().HaveCount(feed.Items.Count);
    }

    [Fact]
    public void ExportToXML_WithAtom_ShouldIncludeEntryDetails()
    {
        // Arrange
        var feed = CreateValidFeed();
        var expectedItem = feed.Items[0];

        // Act
        var (success, xmlContent, error) = _service.ExportToXML(feed, "atom");

        // Assert
        var doc = XDocument.Parse(xmlContent!);
        var ns = doc.Root!.Name.Namespace;
        var entry = doc.Root.Elements(ns + "entry").First();
        
        entry.Element(ns + "title")!.Value.Should().Be(expectedItem.Title);
        entry.Element(ns + "link")!.Attribute("href")!.Value.Should().Be(expectedItem.Link);
        entry.Element(ns + "summary")!.Value.Should().Be(expectedItem.Description);
    }

    #endregion

    #region Sanitization Tests

    [Theory]
    [InlineData("Text with © copyright")]
    [InlineData("Text with • bullets")]
    [InlineData("Text with — dashes")]
    [InlineData("Text with \"smart quotes\"")]
    public void ExportToXML_WithSpecialCharacters_ShouldSanitize(string textWithSpecialChars)
    {
        // Arrange
        var feed = CreateValidFeed();
        feed.Title = textWithSpecialChars;

        // Act
        var (success, xmlContent, error) = _service.ExportToXML(feed, "rss2.0");

        // Assert
        success.Should().BeTrue();
        var doc = XDocument.Parse(xmlContent!);
        doc.Root.Should().NotBeNull();
    }

    [Fact]
    public void ExportToXML_WithControlCharacters_ShouldRemoveThem()
    {
        // Arrange
        var feed = CreateValidFeed();
        feed.Title = "Text with \x01\x02\x03 control chars";

        // Act
        var (success, xmlContent, error) = _service.ExportToXML(feed, "rss2.0");

        // Assert
        success.Should().BeTrue();
        var doc = XDocument.Parse(xmlContent!);
        doc.Root.Should().NotBeNull();
    }

    [Fact]
    public void ExportToXML_WithUnicodeCharacters_ShouldPreserve()
    {
        // Arrange
        var feed = CreateValidFeed();
        feed.Title = "Unicode: 你好世界 🎉 café";

        // Act
        var (success, xmlContent, error) = _service.ExportToXML(feed, "rss2.0");

        // Assert
        success.Should().BeTrue();
        var doc = XDocument.Parse(xmlContent!);
        doc.Root!.Element("channel")!.Element("title")!.Value.Should().Contain("你好世界");
    }

    [Fact]
    public void SanitizeXmlContent_WithNullInput_ShouldReturnEmpty()
    {
        // Act
        var result = _service.SanitizeXmlContent(null);

        // Assert
        result.Should().BeEmpty();
    }

    [Fact]
    public void SanitizeXmlContent_WithEmptyInput_ShouldReturnEmpty()
    {
        // Act
        var result = _service.SanitizeXmlContent("");

        // Assert
        result.Should().BeEmpty();
    }

    [Theory]
    [InlineData("<p>HTML tags</p>")]
    [InlineData("Text & ampersand")]
    [InlineData("Less < and greater >")]
    public void ExportToXML_WithHTMLContent_ShouldHandleCorrectly(string htmlContent)
    {
        // Arrange
        var feed = CreateValidFeed();
        feed.Items[0].Description = htmlContent;

        // Act
        var (success, xmlContent, error) = _service.ExportToXML(feed, "rss2.0");

        // Assert
        success.Should().BeTrue();
        var doc = XDocument.Parse(xmlContent!);
        doc.Root.Should().NotBeNull();
    }

    #endregion

    #region Error Handling Tests

    [Fact]
    public void ExportToXML_WithInvalidFeed_ShouldReturnError()
    {
        // Arrange
        var invalidFeed = new RSSFeed
        {
            Title = "",
            Link = "",
            Description = "",
            Items = new List<RSSItem>()
        };

        // Act
        var (success, xmlContent, error) = _service.ExportToXML(invalidFeed, "rss2.0");

        // Assert
        success.Should().BeFalse();
        xmlContent.Should().BeNull();
        error.Should().Contain("Validation failed");
    }

    [Fact]
    public void ExportToXML_ShouldHandleExceptions()
    {
        // Arrange
        var feed = CreateValidFeed();

        // Act
        var (success, xmlContent, error) = _service.ExportToXML(feed, "rss2.0");

        // Assert - should not throw, even with potential issues
        success.Should().BeTrue();
        xmlContent.Should().NotBeNull();
    }

    #endregion

    #region Performance Tests

    [Fact]
    public void ExportToXML_WithLargeFeed_ShouldCompleteQuickly()
    {
        // Arrange
        var feed = CreateLargeFeed(100);

        // Act
        var stopwatch = System.Diagnostics.Stopwatch.StartNew();
        var (success, xmlContent, error) = _service.ExportToXML(feed, "rss2.0");
        stopwatch.Stop();

        // Assert
        success.Should().BeTrue();
        xmlContent.Should().NotBeNullOrEmpty();
        stopwatch.ElapsedMilliseconds.Should().BeLessThan(1000); // Should complete within 1 second
    }

    [Fact]
    public void ExportToXML_WithVeryLongText_ShouldHandleCorrectly()
    {
        // Arrange
        var feed = CreateValidFeed();
        feed.Items[0].Description = new string('A', 50000);

        // Act
        var (success, xmlContent, error) = _service.ExportToXML(feed, "rss2.0");

        // Assert
        success.Should().BeTrue();
        xmlContent.Should().NotBeNullOrEmpty();
        xmlContent!.Length.Should().BeGreaterThan(50000);
    }

    [Fact]
    public void ExportToXML_MultipleExports_ShouldProduceConsistentResults()
    {
        // Arrange
        var feed = CreateValidFeed();

        // Act
        var (_, xml1, _) = _service.ExportToXML(feed, "rss2.0");
        var (_, xml2, _) = _service.ExportToXML(feed, "rss2.0");

        // Assert
        xml1.Should().NotBeNullOrEmpty();
        xml2.Should().NotBeNullOrEmpty();
        
        // Parse both to compare structure (dates might differ slightly)
        var doc1 = XDocument.Parse(xml1!);
        var doc2 = XDocument.Parse(xml2!);
        
        doc1.Root!.Element("channel")!.Element("title")!.Value
            .Should().Be(doc2.Root!.Element("channel")!.Element("title")!.Value);
    }

    #endregion

    #region Edge Cases

    [Fact]
    public void ExportToXML_WithEmptyOptionalFields_ShouldNotIncludeThem()
    {
        // Arrange
        var feed = new RSSFeed
        {
            Title = "Test",
            Link = "https://example.com",
            Description = "Test description",
            Language = null,
            Copyright = null,
            Items = new List<RSSItem>
            {
                new RSSItem
                {
                    Id = "1",
                    Title = "Item",
                    Description = "Description",
                    Link = null!,
                    PubDate = null!,
                    Author = null!
                }
            }
        };

        // Act
        var (success, xmlContent, error) = _service.ExportToXML(feed, "rss2.0");

        // Assert
        success.Should().BeTrue();
        var doc = XDocument.Parse(xmlContent!);
        var channel = doc.Root!.Element("channel")!;
        
        channel.Element("language").Should().BeNull();
        channel.Element("copyright").Should().BeNull();
    }

    [Fact]
    public void ExportToXML_WithWhitespaceInFields_ShouldTrimOrKeep()
    {
        // Arrange
        var feed = CreateValidFeed();
        feed.Title = "  Title with spaces  ";

        // Act
        var (success, xmlContent, error) = _service.ExportToXML(feed, "rss2.0");

        // Assert
        success.Should().BeTrue();
        var doc = XDocument.Parse(xmlContent!);
        doc.Root!.Element("channel")!.Element("title")!.Value.Should().Contain("Title with spaces");
    }

    [Theory]
    [InlineData("rss2.0")]
    [InlineData("RSS2.0")]
    [InlineData("Rss2.0")]
    public void ExportToXML_WithCaseInsensitiveFormat_ShouldHandleCorrectly(string format)
    {
        // Arrange
        var feed = CreateValidFeed();

        // Act
        var (success, xmlContent, error) = _service.ExportToXML(feed, format);

        // Assert
        success.Should().BeTrue();
        xmlContent.Should().NotBeNullOrEmpty();
    }

    [Fact]
    public void ExportToXML_WithUnknownFormat_ShouldDefaultToRSS()
    {
        // Arrange
        var feed = CreateValidFeed();

        // Act
        var (success, xmlContent, error) = _service.ExportToXML(feed, "unknown-format");

        // Assert
        success.Should().BeTrue();
        var doc = XDocument.Parse(xmlContent!);
        doc.Root!.Name.LocalName.Should().Be("rss");
    }

    [Fact]
    public void ExportToXML_WithEnclosureMissingLength_ShouldExportWithoutLength()
    {
        // Arrange
        var feed = CreateValidFeed();
        feed.Items[0].Enclosure = new RSSEnclosure
        {
            Url = "https://example.com/audio.mp3",
            Type = "audio/mpeg",
            Length = null
        };

        // Act
        var (success, xmlContent, error) = _service.ExportToXML(feed, "rss2.0");

        // Assert
        success.Should().BeTrue();
        xmlContent.Should().Contain("enclosure");
        xmlContent.Should().Contain("https://example.com/audio.mp3");
        xmlContent.Should().Contain("audio/mpeg");
    }

    [Fact]
    public void ValidateRSSFeed_WithEnclosureInvalidUrl_ShouldReturnInvalid()
    {
        // Arrange
        var feed = CreateValidFeed();
        feed.Items[0].Enclosure = new RSSEnclosure
        {
            Url = "not-a-valid-url",
            Type = "audio/mpeg"
        };

        // Act
        var (isValid, errors) = _service.ValidateRSSFeed(feed);

        // Assert
        isValid.Should().BeFalse();
        errors.Should().Contain(e => e.Contains("Enclosure URL must be a valid URL"));
    }

    [Fact]
    public void ExportToXML_WithItemsHavingNoGuid_ShouldNotIncludeGuid()
    {
        // Arrange
        var feed = CreateValidFeed();
        feed.Items[0].Guid = null!;

        // Act
        var (success, xmlContent, error) = _service.ExportToXML(feed, "rss2.0");

        // Assert
        success.Should().BeTrue();
        var doc = XDocument.Parse(xmlContent!);
        var firstItem = doc.Root!.Element("channel")!.Elements("item").First();
        firstItem.Element("guid").Should().BeNull();
    }

    [Fact]
    public void ExportToXML_WithAtomAndNoContent_ShouldNotIncludeContent()
    {
        // Arrange
        var feed = CreateValidFeed();
        feed.Items[0].Content = null;

        // Act
        var (success, xmlContent, error) = _service.ExportToXML(feed, "atom");

        // Assert
        success.Should().BeTrue();
        var doc = XDocument.Parse(xmlContent!);
        var ns = doc.Root!.GetDefaultNamespace();
        var firstEntry = doc.Root.Elements(ns + "entry").First();
        firstEntry.Element(ns + "content").Should().BeNull();
    }

    [Fact]
    public void ExportToXML_WithAtomAndNoAuthor_ShouldNotIncludeAuthor()
    {
        // Arrange
        var feed = CreateValidFeed();
        feed.Items[0].Author = null;

        // Act
        var (success, xmlContent, error) = _service.ExportToXML(feed, "atom");

        // Assert
        success.Should().BeTrue();
        var doc = XDocument.Parse(xmlContent!);
        var ns = doc.Root!.GetDefaultNamespace();
        var firstEntry = doc.Root.Elements(ns + "entry").First();
        firstEntry.Element(ns + "author").Should().BeNull();
    }

    [Fact]
    public void ExportToXML_WithAtomAndNoPubDate_ShouldNotIncludeUpdated()
    {
        // Arrange
        var feed = CreateValidFeed();
        feed.Items[0].PubDate = null!;

        // Act
        var (success, xmlContent, error) = _service.ExportToXML(feed, "atom");

        // Assert
        success.Should().BeTrue();
        var doc = XDocument.Parse(xmlContent!);
        var ns = doc.Root!.GetDefaultNamespace();
        var firstEntry = doc.Root.Elements(ns + "entry").First();
        // Entry should not have updated element when no PubDate
        firstEntry.Element(ns + "updated").Should().BeNull();
    }

    [Fact]
    public void ExportToXML_WithAtomAndNoCategories_ShouldNotIncludeCategory()
    {
        // Arrange
        var feed = CreateValidFeed();
        feed.Items[0].Category = null;

        // Act
        var (success, xmlContent, error) = _service.ExportToXML(feed, "atom");

        // Assert
        success.Should().BeTrue();
        var doc = XDocument.Parse(xmlContent!);
        var ns = doc.Root!.GetDefaultNamespace();
        var firstEntry = doc.Root.Elements(ns + "entry").First();
        firstEntry.Elements(ns + "category").Should().BeEmpty();
    }

    [Fact]
    public void ExportToXML_WithRSSItemHavingEmptyCategories_ShouldNotIncludeEmptyCategories()
    {
        // Arrange
        var feed = CreateValidFeed();
        feed.Items[0].Category = new List<string> { "Tech", null!, "", "   " };

        // Act
        var (success, xmlContent, error) = _service.ExportToXML(feed, "rss2.0");

        // Assert
        success.Should().BeTrue();
        var doc = XDocument.Parse(xmlContent!);
        var categories = doc.Root!.Element("channel")!.Elements("item").First().Elements("category");
        categories.Should().HaveCount(1);
        categories.First().Value.Should().Be("Tech");
    }

    [Fact]
    public void ExportToXML_WithAtomAndEmptyCategories_ShouldSkipEmptyCategories()
    {
        // Arrange
        var feed = CreateValidFeed();
        feed.Items[0].Category = new List<string> { "Tech", "", "   ", "News" };

        // Act
        var (success, xmlContent, error) = _service.ExportToXML(feed, "atom");

        // Assert
        success.Should().BeTrue();
        var doc = XDocument.Parse(xmlContent!);
        var ns = doc.Root!.GetDefaultNamespace();
        var categories = doc.Root.Elements(ns + "entry").First().Elements(ns + "category");
        categories.Should().HaveCount(2);
    }

    #endregion

    #region Helper Methods

    private RSSFeed CreateValidFeed()
    {
        return new RSSFeed
        {
            Title = "Test Feed",
            Link = "https://example.com/feed",
            Description = "A test feed for unit testing",
            Language = "en-us",
            Copyright = "Copyright 2025",
            LastBuildDate = "2025-12-13T12:00:00Z",
            PubDate = "2025-12-13T12:00:00Z",
            Items = new List<RSSItem>
            {
                new RSSItem
                {
                    Id = "1",
                    Title = "First Item",
                    Link = "https://example.com/item1",
                    Description = "Description of first item",
                    PubDate = "2025-12-13T10:00:00Z",
                    Guid = "https://example.com/item1",
                    Author = "John Doe"
                },
                new RSSItem
                {
                    Id = "2",
                    Title = "Second Item",
                    Link = "https://example.com/item2",
                    Description = "Description of second item",
                    PubDate = "2025-12-13T09:00:00Z",
                    Guid = "item-2",
                    Author = "Jane Smith"
                }
            }
        };
    }

    private RSSFeed CreateLargeFeed(int itemCount)
    {
        var feed = CreateValidFeed();
        feed.Items = new List<RSSItem>();

        for (int i = 1; i <= itemCount; i++)
        {
            feed.Items.Add(new RSSItem
            {
                Id = i.ToString(),
                Title = $"Item {i}",
                Link = $"https://example.com/item{i}",
                Description = $"Description for item {i}",
                PubDate = $"2025-12-13T{i % 24:D2}:00:00Z",
                Guid = $"item-{i}",
                Author = "Test Author"
            });
        }

        return feed;
    }

    #endregion
}
