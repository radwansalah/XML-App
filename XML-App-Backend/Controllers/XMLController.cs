using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using XML_App_Backend.Models;
using XML_App_Backend.Services;

namespace XML_App_Backend.Controllers;

[ApiController]
[Route("api/[controller]")]
[EnableRateLimiting("api")]
public class XMLController : ControllerBase
{
    private readonly RSSParserService _rssParserService;
    private readonly XMLExportService _xmlExportService;
    private readonly ILogger<XMLController> _logger;

    public XMLController(
        RSSParserService rssParserService, 
        XMLExportService xmlExportService,
        ILogger<XMLController> logger)
    {
        _rssParserService = rssParserService;
        _xmlExportService = xmlExportService;
        _logger = logger;
    }

    /// <summary>
    /// Parses an RSS feed from the provided URL
    /// </summary>
    /// <param name="url">The RSS feed URL</param>
    /// <returns>Parsed RSS feed data or error response</returns>
    [HttpGet("parse")]
    [EnableRateLimiting("parse")]
    [ProducesResponseType(typeof(ApiResponse<RSSFeed>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiResponse<RSSFeed>), StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<ApiResponse<RSSFeed>>> ParseRSSFeed([FromQuery] string url)
    {
        try
        {
            // Step 1: Validate URL
            var (isValidUrl, urlError) = _rssParserService.ValidateUrl(url);
            if (!isValidUrl)
            {
                _logger.LogWarning("Invalid URL provided: {Url}. Error: {Error}", url, urlError);
                return BadRequest(new ApiResponse<RSSFeed>
                {
                    Success = false,
                    ErrorMessage = urlError,
                    ErrorType = "validation"
                });
            }

            // Step 2: Fetch RSS feed
            var (fetchSuccess, xmlContent, fetchError) = await _rssParserService.FetchRSSFeed(url);
            if (!fetchSuccess || xmlContent == null)
            {
                _logger.LogError("Failed to fetch RSS feed from {Url}. Error: {Error}", url, fetchError);
                return BadRequest(new ApiResponse<RSSFeed>
                {
                    Success = false,
                    ErrorMessage = fetchError,
                    ErrorType = "network"
                });
            }

            // Step 3: Validate XML
            var (isValidXml, xmlError) = _rssParserService.ValidateXML(xmlContent);
            if (!isValidXml)
            {
                _logger.LogError("Invalid XML received from {Url}. Error: {Error}", url, xmlError);
                return BadRequest(new ApiResponse<RSSFeed>
                {
                    Success = false,
                    ErrorMessage = xmlError,
                    ErrorType = "parsing"
                });
            }

            // Step 4: Parse RSS feed
            var (parseSuccess, feed, parseError) = _rssParserService.ParseRSSFeed(xmlContent);
            if (!parseSuccess || feed == null)
            {
                _logger.LogError("Failed to parse RSS feed from {Url}. Error: {Error}", url, parseError);
                return BadRequest(new ApiResponse<RSSFeed>
                {
                    Success = false,
                    ErrorMessage = parseError,
                    ErrorType = "parsing"
                });
            }

            _logger.LogInformation("Successfully parsed RSS feed from {Url}. Items count: {Count}", url, feed.Items.Count);

            return Ok(new ApiResponse<RSSFeed>
            {
                Success = true,
                Data = feed
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Unexpected error parsing RSS feed from URL: {Url}", url);
            return StatusCode(StatusCodes.Status500InternalServerError, new ApiResponse<RSSFeed>
            {
                Success = false,
                ErrorMessage = "An unexpected error occurred while processing the RSS feed",
                ErrorType = "unknown"
            });
        }
    }

    /// <summary>
    /// Health check endpoint
    /// </summary>
    [HttpGet("health")]
    public IActionResult Health()
    {
        return Ok(new { status = "healthy", timestamp = DateTime.UtcNow });
    }

    /// <summary>
    /// Exports edited RSS feed data to XML format
    /// </summary>
    /// <param name="feed">The RSS feed data to export</param>
    /// <param name="format">Output format: rss2.0 or atom (default: rss2.0)</param>
    /// <returns>XML file download</returns>
    [HttpPost("export")]
    [ProducesResponseType(typeof(FileResult), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiResponse<object>), StatusCodes.Status400BadRequest)]
    public IActionResult ExportToXML([FromBody] RSSFeed feed, [FromQuery] string format = "rss2.0")
    {
        try
        {
            if (feed == null)
            {
                _logger.LogWarning("Export request received with null feed data");
                return BadRequest(new ApiResponse<object>
                {
                    Success = false,
                    ErrorMessage = "Feed data is required",
                    ErrorType = "validation"
                });
            }

            _logger.LogInformation("Exporting RSS feed '{Title}' with {Count} items to {Format}", 
                feed.Title, feed.Items?.Count ?? 0, format);

            // Generate XML
            var (success, xmlContent, error) = _xmlExportService.ExportToXML(feed, format);

            if (!success || xmlContent == null)
            {
                _logger.LogError("Failed to export feed. Error: {Error}", error);
                return BadRequest(new ApiResponse<object>
                {
                    Success = false,
                    ErrorMessage = error,
                    ErrorType = "validation"
                });
            }

            // Sanitize filename
            var safeTitle = string.Join("_", feed.Title.Split(Path.GetInvalidFileNameChars()));
            if (string.IsNullOrWhiteSpace(safeTitle))
            {
                safeTitle = "rss_feed";
            }

            var fileName = $"{safeTitle}_{DateTime.Now:yyyyMMdd_HHmmss}.xml";
            var contentType = "application/xml";

            _logger.LogInformation("Successfully exported feed to XML. File: {FileName}, Size: {Size} bytes", 
                fileName, xmlContent.Length);

            return File(
                System.Text.Encoding.UTF8.GetBytes(xmlContent),
                contentType,
                fileName
            );
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Unexpected error exporting RSS feed to XML");
            return StatusCode(StatusCodes.Status500InternalServerError, new ApiResponse<object>
            {
                Success = false,
                ErrorMessage = "An unexpected error occurred while exporting the feed",
                ErrorType = "unknown"
            });
        }
    }
}
