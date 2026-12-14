# Gives the lightbox the shape of every photo it opens, read from the image files when the site is built.
#
# PhotoSwipe has to know a photo's width and height before the photo is there. The script used to take the shape
# from the thumbnail on the page, but thumbnails load lazily: a photo tapped too early had no size, and was drawn
# as wide and as high as the screen, out of shape (docs/decisions.md, 2026-12-14).
#
# In a template:  data-size="{{ '/assets/img/general/2000/interior-2-2000.jpeg' | photo_size }}"  gives  2000x1500
# Catalogue photos get theirs from catalog_generator.rb. Read by assets/js/lightbox.js.
#
# Only the header is read, for the two formats the site's photos have (WebP and JPEG). A file that is missing or
# that can't be read gives an empty size and a warning in the build's log, never a failed build: the shop's
# catalogue updates go through this too. The script then falls back on the thumbnail.
module Jekyll
  module PhotoSize
    # JPEG segments that carry the size: the start-of-frame markers, without DHT (C4), JPG (C8) and DAC (CC).
    JPEG_FRAMES = ((0xC0..0xCF).to_a - [0xC4, 0xC8, 0xCC]).freeze

    # "1400x1867" for an image file, nil when it can't be read.
    def self.read(path)
      size = File.open(path, 'rb') { |file| webp(file) || jpeg(file) }
      return size.join('x') if size&.all? { |side| side.to_i.positive? }

      Jekyll.logger.warn 'PhotoSize:', "no size found in #{path}"
      nil
    rescue SystemCallError => e
      Jekyll.logger.warn 'PhotoSize:', e.message
      nil
    end

    def self.webp(file)
      file.rewind
      head = file.read(30).to_s
      return unless head.bytesize == 30 && head[0, 4] == 'RIFF' && head[8, 4] == 'WEBP'

      case head[12, 4]
      when 'VP8 ' # lossy: 14 bits each, after the frame tag and the start code
        head[26, 4].unpack('v2').map { |side| side & 0x3FFF }
      when 'VP8L' # lossless: 14 bits each, minus one, packed after the signature byte
        bits = head[21, 4].unpack1('V')
        [(bits & 0x3FFF) + 1, ((bits >> 14) & 0x3FFF) + 1]
      when 'VP8X' # extended: 24 bits each, minus one
        [head[24, 3], head[27, 3]].map { |side| "#{side}\0".b.unpack1('V') + 1 }
      end
    end

    # Photos turned by their EXIF orientation are not handled: the site's photos have the rotation applied.
    def self.jpeg(file)
      file.rewind
      return unless file.read(2) == "\xFF\xD8".b

      while (byte = file.getbyte)
        next unless byte == 0xFF

        marker = file.getbyte
        marker = file.getbyte while marker == 0xFF # padding
        length = file.read(2)&.unpack1('n')
        return unless length

        if JPEG_FRAMES.include?(marker)
          height, width = file.read(5).to_s.unpack('xnn')
          return [width, height]
        end
        file.seek(length - 2, IO::SEEK_CUR)
      end
    end

    private_class_method :webp, :jpeg
  end

  module PhotoSizeFilter
    def photo_size(path)
      PhotoSize.read(File.join(@context.registers[:site].source, path.to_s))
    end
  end
end

Liquid::Template.register_filter(Jekyll::PhotoSizeFilter)
