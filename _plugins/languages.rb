# The source folder identifies the original language. A translation adds
# a locale suffix to the same filename, independent of the translated title.
class PortfolioLanguages < Jekyll::Generator
  priority :high

  def generate(site)
    @site = site
    settings = site.data.fetch('languages')
    @default = settings.fetch('default')
    @codes = settings.fetch('languages').keys
    @feeds = @codes.to_h { |code| [code, []] }

    posts = site.posts.docs
    groups = posts.group_by { |post| split_locale(post.relative_path).first }
    posts.clear
    used_slugs = %w[about contact]
    groups.each do |path, versions|
      original = path.split('/').first
      original = @default unless @codes.include?(original)
      variants = index_versions(versions, original)
      source = variants.fetch(original) { variants.values.first }
      posts << source
      slug = File.basename(path).sub(/^\d{4}-\d{2}-\d{2}-/, '')
      if used_slugs.include?(slug)
        raise Jekyll::Errors::FatalException, "Duplicate localized URL for #{path}. Choose a unique post slug."
      end
      used_slugs << slug
      localize(variants, source, "/#{slug}/", 'post')
    end
    posts.sort!
    @feeds.each_value { |entries| entries.sort_by! { |entry| entry['date'] }.reverse! }

    pages = site.pages.select { |page| %w[home page].include?(page.data['layout']) && page.name.end_with?('.markdown') }
    pages.group_by { |page| split_locale(page.name).first }.each do |name, versions|
      variants = index_versions(versions, @default)
      source = variants.fetch(@default)
      site.pages.delete_if { |page| versions.include?(page) && !page.equal?(source) }
      localize(variants, source, name == 'index' ? '/' : "/#{name}/", source.data['layout'])
    end
  end

  def split_locale(path)
    stem = path.delete_suffix(File.extname(path))
    suffix = File.extname(stem).delete_prefix('.')
    @codes.include?(suffix) ? [stem.delete_suffix(".#{suffix}"), suffix] : [stem, nil]
  end

  def index_versions(versions, original)
    versions.to_h { |item| [split_locale(item.path).last || original, item] }
  end

  def localize(variants, source, path, layout)
    if layout == 'post' && !source.content.strip.empty?
      # An empty translation of a written article should still show the original.
      variants = variants.reject { |_, entry| entry.content.strip.empty? }
    end
    paths = @codes.to_h { |code| [code, "/#{code}#{path}"] }
    translated = layout == 'home' ? paths : paths.slice(*variants.keys)
    @codes.each do |code|
      item = variants.fetch(code, source)
      language = layout == 'home' ? code : variants.key(item)
      data = source.data.merge(item.data)
      data.merge!('layout' => layout, 'locale' => code, 'content_language' => language,
                  'links' => paths, 'alternates' => translated, 'canonical' => paths[language],
                  'permalink' => paths[code], 'section_path' => path)
      if layout == 'post'
        data['date'] = source.date
        %w[section cover portfolio_hidden].each { |key| data[key] = source.data[key] }
        %w[media photos].each do |key|
          next unless source.data[key]

          # Keep the original media order and URLs, even for an older translation.
          translations = Array(item.data[key]).group_by { |slide| slide['src'] }
          data[key] = source.data[key].map do |slide|
            text = translations[slide['src']]&.shift || {}
            slide.merge(text.slice('alt', 'caption').reject { |_, value| value.to_s.empty? })
          end
        end
        @feeds[code] << data.merge('url' => paths[code])
      elsif layout == 'home'
        data['entries'] = @feeds[code]
      end
      page = Jekyll::PageWithoutAFile.new(@site, @site.source, '', 'index.md')
      page.data = data
      page.content = item.content
      @site.pages << page
    end

    # Keep the original URLs as working entry points and point crawlers at the localized URLs.
    source.data.merge!('locale' => variants.key(source), 'content_language' => variants.key(source),
                       'links' => paths, 'alternates' => translated, 'canonical' => paths[variants.key(source)],
                       'section_path' => path)
    if layout == 'home'
      source.data['entries'] = @feeds[@default]
      source.data['detect_language'] = true
    end
  end
end
