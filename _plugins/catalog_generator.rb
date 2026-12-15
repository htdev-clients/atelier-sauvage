require 'csv'
require 'json'

module Jekyll
  # Reads _database/catalog.csv into site.data['catalog'], gives every item its own page
  # (/catalogue/<number>/, in every language: polyglot re-runs generators once per language) and,
  # on the default-language pass only, writes /catalogue.json: what the quote request Function
  # (functions/api/devis.js) and the "Ma demande" list (assets/js/quote.js) read item names,
  # prices and sold status from.
  class CatalogGenerator < Generator
    safe true
    priority :highest

    # Item numbers become URL segments; the Function checks them with the same rule.
    SAFE_NUMBER = /\A[0-9A-Za-z]{1,20}\z/

    def generate(site)
      csv_path = File.join(site.source, '_database', 'catalog.csv')
      # Path to your images (Source of Truth)
      img_dir = File.join(site.source, 'assets', 'img', 'catalog', '1400')

      unless File.exist?(csv_path)
        puts "⚠️ [CatalogGenerator] Could not find file: #{csv_path}"
        return
      end

      csv_text = File.read(csv_path, encoding: 'bom|utf-8')

      begin
        # Scan the image dir once and group each item's extra-image indices.
        # Matches '{number}-{index}-1400.webp'; base images ('{number}-1400.webp')
        # have no index segment and are correctly excluded.
        extra_indices = {}
        if Dir.exist?(img_dir)
          Dir.children(img_dir).each do |fname|
            m = fname.match(/\A(.+)-(\d+)-1400\.webp\z/)
            next unless m
            (extra_indices[m[1]] ||= []) << m[2].to_i
          end
          extra_indices.each_value(&:sort!)
        end

        rows = CSV.parse(csv_text,
          headers: true,
          col_sep: ';',
          liberal_parsing: true
        ).map do |row|
          row_hash = row.to_hash

          # 'pending' rows are not published at all.
          current_status = row_hash['statut'].to_s.downcase.strip
          next nil if current_status == 'pending'

          row_hash['number'] = row_hash['number'].to_s.strip
          number = row_hash['number']
          row_hash['category'] = row_hash['category'].to_s.strip
          row_hash['sold'] = current_status == 'vendu'

          # 1. Extra images are whatever is actually on disk. Gaps in the
          #    numbering (e.g. -1, -3, -4 with -2 missing) are tolerated:
          #    every present image is rendered, in ascending index order.
          indices = extra_indices.fetch(number, [])

          # 2. 'images' counts the main image plus the extras;
          #    'image_indices' tells the lightbox which suffixes actually exist.
          row_hash['images'] = 1 + indices.length
          row_hash['image_indices'] = indices

          # 3. The shape of each photo ("1400x1867"), for the lightbox: the main
          #    one, then the extras in the order of image_indices.
          row_hash['size'] = PhotoSize.read(File.join(img_dir, "#{number}-1400.webp"))
          row_hash['image_sizes'] = indices.map do |index|
            PhotoSize.read(File.join(img_dir, "#{number}-#{index}-1400.webp"))
          end

          # 4. Its own page, unless the number cannot be a URL segment.
          row_hash['has_page'] = SAFE_NUMBER.match?(number)
          row_hash
        end.compact

        site.data['catalog'] = rows

        rows.each do |item|
          if item['has_page']
            site.pages << ProductPage.new(site, item)
          else
            puts "⚠️ [CatalogGenerator] No page for item #{item['number'].inspect}: not a plain number"
          end
        end

        # Build data for the Function and the list: once, on the default-language pass.
        if site.active_lang.to_s.empty? || site.active_lang == site.default_lang
          site.pages << CatalogDataPage.new(site, rows)
        end
      rescue => e
        puts "❌ [CatalogGenerator] Error: #{e.message}"
      end
    end
  end

  # An item's page, made by the generator: no source file on disk, so its data is set here.
  # Layout: _layouts/product.html.
  class ProductPage < Jekyll::Page
    def initialize(site, item)
      @site = site
      @base = site.source
      @dir  = File.join('catalogue', item['number'])
      @name = 'index.html'
      process(@name)
      self.content = ''
      self.data = {
        'layout'    => 'product',
        'i18n_key'  => 'product',
        'item'      => item,
        'nav_solid' => true
      }
    end
  end

  # /catalogue.json: item names, prices and sold status, for functions/api/devis.js (through the
  # ASSETS binding) and assets/js/quote.js. Never Liquid-rendered: a description with {{ in it
  # would break it.
  class CatalogDataPage < Jekyll::Page
    def initialize(site, rows)
      @site = site
      @base = site.source
      @dir  = ''
      @name = 'catalogue.json'
      process(@name)
      items = {}
      rows.each do |r|
        next unless r['has_page']
        items[r['number']] = {
          'description' => r['description'].to_s.strip,
          'category'    => r['category'],
          'prix'        => r['prix'].to_s.strip,
          'sold'        => r['sold']
        }
      end
      self.content = JSON.generate({
        'generated' => site.time.utc.iso8601,
        # The delivery countries the form offers (_data/shop.yml), checked by the Function.
        'countries' => Array(site.data.dig('shop', 'delivery_countries')).map(&:to_s),
        'items'     => items
      })
      self.data = { 'layout' => nil, 'sitemap' => false, 'render_with_liquid' => false }
    end
  end
end
