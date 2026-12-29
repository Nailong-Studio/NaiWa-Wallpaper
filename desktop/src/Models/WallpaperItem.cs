using Avalonia.Media.Imaging;
using CommunityToolkit.Mvvm.ComponentModel;

namespace NaiWaWallpaper.Models;

public sealed partial class WallpaperItem : ObservableObject
{
    [ObservableProperty]
    private Bitmap? _thumb;

    [ObservableProperty]
    private Bitmap? _preview;

    [ObservableProperty]
    [NotifyPropertyChangedFor(nameof(FavoriteGlyph))]
    private bool _isFavorite;

    public required string Key { get; init; }
    public required string Title { get; init; }
    public required string Category { get; init; }
    public required string CategoryLabel { get; init; }
    public required string Source { get; init; }
    public required string FilePath { get; init; }
    public required string ThumbPath { get; init; }
    public int Width { get; init; }
    public int Height { get; init; }

    public string DisplayTitle => Title.StartsWith("奶蛙-", StringComparison.Ordinal)
        ? Title[3..]
        : Title;

    public string MetaLine => $"{Width} × {Height} · {CategoryLabel}";

    public string Orientation => Width >= Height * 1.5 ? "横屏"
        : Height >= Width * 1.5 ? "竖屏"
        : "近方形";

    public string DetailMeta => $"{Width} × {Height} · {Orientation} · {CategoryLabel}";

    public string FavoriteGlyph => IsFavorite ? "★ 已收藏" : "☆ 收藏";
}
