using Microsoft.Extensions.Diagnostics.HealthChecks;

namespace XML_App_Backend.Services;

/// <summary>
/// Health check for RSS Parser Service functionality
/// </summary>
public class RSSParserHealthCheck : IHealthCheck
{
    private readonly ILogger<RSSParserHealthCheck> _logger;
    private readonly IServiceProvider _serviceProvider;

    public RSSParserHealthCheck(
        ILogger<RSSParserHealthCheck> logger,
        IServiceProvider serviceProvider)
    {
        _logger = logger;
        _serviceProvider = serviceProvider;
    }

    /// <summary>
    /// Performs health check by testing RSS parser functionality
    /// </summary>
    public Task<HealthCheckResult> CheckHealthAsync(
        HealthCheckContext context,
        CancellationToken cancellationToken = default)
    {
        try
        {
            using var scope = _serviceProvider.CreateScope();
            var rssParser = scope.ServiceProvider.GetRequiredService<RSSParserService>();

            // Test URL validation
            var (isValid, error) = rssParser.ValidateUrl("https://example.com/feed.xml");
            if (!isValid)
            {
                _logger.LogWarning("RSS Parser health check: URL validation failed");
                return Task.FromResult(HealthCheckResult.Degraded("URL validation not working properly"));
            }

            // Test XML validation with minimal valid RSS
            var testXml = @"<?xml version=""1.0""?>
                <rss version=""2.0"">
                    <channel>
                        <title>Test</title>
                        <link>https://example.com</link>
                        <description>Test</description>
                        <item>
                            <title>Test Item</title>
                        </item>
                    </channel>
                </rss>";

            var (isValidXml, xmlError) = rssParser.ValidateXML(testXml);
            if (!isValidXml)
            {
                _logger.LogWarning("RSS Parser health check: XML validation failed - {Error}", xmlError);
                return Task.FromResult(HealthCheckResult.Degraded("XML validation not working properly"));
            }

            // Test parsing
            var (parseSuccess, feed, parseError) = rssParser.ParseRSSFeed(testXml);
            if (!parseSuccess || feed == null)
            {
                _logger.LogWarning("RSS Parser health check: RSS parsing failed - {Error}", parseError);
                return Task.FromResult(HealthCheckResult.Degraded("RSS parsing not working properly"));
            }

            _logger.LogInformation("RSS Parser health check: All checks passed");
            return Task.FromResult(HealthCheckResult.Healthy("RSS Parser service is functioning correctly"));
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "RSS Parser health check failed with exception");
            return Task.FromResult(HealthCheckResult.Unhealthy(
                "RSS Parser service encountered an error",
                ex));
        }
    }
}
