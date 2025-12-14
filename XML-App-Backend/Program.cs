using System.Diagnostics;
using System.Reflection;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.RateLimiting;
using XML_App_Backend.Services;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.
builder.Services.AddControllers();

// Register HttpClient for RSS Parser Service
builder.Services.AddHttpClient<RSSParserService>(client =>
{
    client.Timeout = TimeSpan.FromSeconds(30);
});

// Register RSS Parser Service
builder.Services.AddScoped<RSSParserService>();

// Register XML Export Service
builder.Services.AddScoped<XMLExportService>();

// Add Memory Cache
builder.Services.AddMemoryCache();

// Configure Rate Limiting
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    
    // Fixed window rate limiter for API endpoints
    options.AddFixedWindowLimiter("api", opt =>
    {
        opt.Window = TimeSpan.FromMinutes(1);
        opt.PermitLimit = 60; // 60 requests per minute
        opt.QueueLimit = 0;
    });
    
    // Stricter rate limit for parse endpoint (resource-intensive)
    options.AddFixedWindowLimiter("parse", opt =>
    {
        opt.Window = TimeSpan.FromMinutes(1);
        opt.PermitLimit = 20; // 20 parse requests per minute
        opt.QueueLimit = 0;
    });
});

// Configure CORS
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
    {
        policy.WithOrigins("http://localhost:5173", "http://localhost:5174", "http://localhost:3000")
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials();
    });
});

// Add Health Checks
builder.Services.AddHealthChecks()
    .AddCheck("self", () => Microsoft.Extensions.Diagnostics.HealthChecks.HealthCheckResult.Healthy("API is running"))
    .AddCheck<RSSParserHealthCheck>("rss_parser");

// Configure Swagger/OpenAPI
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new Microsoft.OpenApi.Models.OpenApiInfo
    {
        Title = "RSS Feed Parser API",
        Version = "v1",
        Description = "API for parsing and exporting RSS/Atom feeds with validation and sanitization",
        Contact = new Microsoft.OpenApi.Models.OpenApiContact
        {
            Name = "RSS Parser Team",
            Email = "support@rssparser.com"
        }
    });

    // Include XML comments for better API documentation
    var xmlFile = $"{Assembly.GetExecutingAssembly().GetName().Name}.xml";
    var xmlPath = Path.Combine(AppContext.BaseDirectory, xmlFile);
    if (File.Exists(xmlPath))
    {
        c.IncludeXmlComments(xmlPath);
    }
});

var app = builder.Build();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI(c =>
    {
        c.SwaggerEndpoint("/swagger/v1/swagger.json", "RSS Feed Parser API v1");
        c.RoutePrefix = "swagger";
    });
}

// Request/Response Logging Middleware
app.Use(async (context, next) =>
{
    var logger = context.RequestServices.GetRequiredService<ILogger<Program>>();
    var sw = Stopwatch.StartNew();
    
    var requestPath = context.Request.Path;
    var requestMethod = context.Request.Method;
    
    logger.LogInformation("HTTP Request: {Method} {Path}", requestMethod, requestPath);
    
    try
    {
        await next();
        sw.Stop();
        
        logger.LogInformation("HTTP Response: {Method} {Path} - Status: {StatusCode} - Duration: {ElapsedMs}ms", 
            requestMethod, requestPath, context.Response.StatusCode, sw.ElapsedMilliseconds);
    }
    catch (Exception ex)
    {
        sw.Stop();
        logger.LogError(ex, "HTTP Request Failed: {Method} {Path} - Duration: {ElapsedMs}ms", 
            requestMethod, requestPath, sw.ElapsedMilliseconds);
        throw;
    }
});

app.UseHttpsRedirection();

// Enable CORS
app.UseCors("AllowFrontend");

// Enable Rate Limiting
app.UseRateLimiter();

app.UseAuthorization();

app.MapControllers();

// Health check endpoint
app.MapHealthChecks("/health");

app.Run();
