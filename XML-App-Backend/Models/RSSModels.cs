using System.ComponentModel.DataAnnotations;

namespace XML_App_Backend.Models;

/// <summary>
/// Represents an RSS feed item
/// </summary>
public class RSSItem
{
    [Required(ErrorMessage = "Id is required")]
    [StringLength(500, ErrorMessage = "Id cannot exceed 500 characters")]
    public string Id { get; set; } = string.Empty;

    [Required(ErrorMessage = "Title is required")]
    [StringLength(1000, ErrorMessage = "Title cannot exceed 1000 characters")]
    public string Title { get; set; } = string.Empty;

    [Url(ErrorMessage = "Link must be a valid URL")]
    [StringLength(2048, ErrorMessage = "Link cannot exceed 2048 characters")]
    public string? Link { get; set; }

    [StringLength(50000, ErrorMessage = "Description cannot exceed 50000 characters")]
    public string Description { get; set; } = string.Empty;

    [Required(ErrorMessage = "PubDate is required")]
    [StringLength(100, ErrorMessage = "PubDate cannot exceed 100 characters")]
    public string PubDate { get; set; } = string.Empty;

    [StringLength(500, ErrorMessage = "Author cannot exceed 500 characters")]
    public string? Author { get; set; }

    public List<string>? Category { get; set; }

    [StringLength(500, ErrorMessage = "Guid cannot exceed 500 characters")]
    public string? Guid { get; set; }

    public RSSEnclosure? Enclosure { get; set; }

    [StringLength(100000, ErrorMessage = "Content cannot exceed 100000 characters")]
    public string? Content { get; set; }
}

/// <summary>
/// Represents an RSS feed
/// </summary>
public class RSSFeed
{
    [Required(ErrorMessage = "Title is required")]
    [StringLength(1000, ErrorMessage = "Title cannot exceed 1000 characters")]
    public string Title { get; set; } = string.Empty;

    [StringLength(50000, ErrorMessage = "Description cannot exceed 50000 characters")]
    public string Description { get; set; } = string.Empty;

    [Url(ErrorMessage = "Link must be a valid URL")]
    [StringLength(2048, ErrorMessage = "Link cannot exceed 2048 characters")]
    public string? Link { get; set; }

    [StringLength(50, ErrorMessage = "Language cannot exceed 50 characters")]
    public string? Language { get; set; }

    [StringLength(1000, ErrorMessage = "Copyright cannot exceed 1000 characters")]
    public string? Copyright { get; set; }

    [StringLength(100, ErrorMessage = "LastBuildDate cannot exceed 100 characters")]
    public string? LastBuildDate { get; set; }

    [StringLength(100, ErrorMessage = "PubDate cannot exceed 100 characters")]
    public string? PubDate { get; set; }

    [Required(ErrorMessage = "Items collection is required")]
    public List<RSSItem> Items { get; set; } = new();
}

/// <summary>
/// Represents an enclosure in an RSS item
/// </summary>
public class RSSEnclosure
{
    [Required(ErrorMessage = "Url is required")]
    [Url(ErrorMessage = "Url must be a valid URL")]
    [StringLength(2048, ErrorMessage = "Url cannot exceed 2048 characters")]
    public string Url { get; set; } = string.Empty;

    [Required(ErrorMessage = "Type is required")]
    [StringLength(100, ErrorMessage = "Type cannot exceed 100 characters")]
    public string Type { get; set; } = string.Empty;

    [StringLength(50, ErrorMessage = "Length cannot exceed 50 characters")]
    public string? Length { get; set; }
}

/// <summary>
/// API response wrapper
/// </summary>
public class ApiResponse<T>
{
    public bool Success { get; set; }
    public T? Data { get; set; }
    public string? ErrorMessage { get; set; }
    public string? ErrorType { get; set; }
}
