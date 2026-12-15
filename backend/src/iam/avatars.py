from base64 import b64encode
from io import BytesIO

from PIL import Image, ImageOps, UnidentifiedImageError

MAX_PIXELS = 20_000_000
THUMBNAIL_SIZE = (192, 192)


def profile_thumbnail(data: bytes) -> str:
    """Store a bounded, metadata-free JPEG thumbnail in the IAM profile."""
    try:
        with Image.open(BytesIO(data), formats=("JPEG", "PNG", "WEBP")) as source:
            if source.width * source.height > MAX_PIXELS:
                raise ValueError("Разрешение фото превышает 20 мегапикселей")
            source.draft("RGB", THUMBNAIL_SIZE)
            ImageOps.exif_transpose(source, in_place=True)
            foreground = ImageOps.fit(source, THUMBNAIL_SIZE).convert("RGBA")
            thumbnail = Image.new("RGB", foreground.size, "white")
            thumbnail.paste(foreground, mask=foreground.getchannel("A"))
            output = BytesIO()
            thumbnail.save(output, "JPEG", quality=80)
    except (
        UnidentifiedImageError,
        Image.DecompressionBombError,
        OSError,
        SyntaxError,
        OverflowError,
    ) as exc:
        raise ValueError("Выберите фотографию в формате JPEG, PNG или WebP") from exc
    return "data:image/jpeg;base64," + b64encode(output.getvalue()).decode("ascii")
