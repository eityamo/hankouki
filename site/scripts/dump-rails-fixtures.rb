# 現行 Rails 版（Prawn）の描画命令を JSON に書き出す。JS 版の PDF がこれと一致するかをテストする。
# 使い方（リポジトリ直下）: bin/rails runner site/scripts/dump-rails-fixtures.rb
require "json"

module DrawLog
  def self.ops = @ops ||= []
  def self.offset = @offset ||= [0, 0]

  def draw_text!(text, options)
    x, y = map_to_absolute(options[:at])
    log(op: "text", text: text.dup.force_encoding("UTF-8"), x:, y:, size: font_size, font: font.name.to_s[%r{[^/]+\z}].sub(/\.\w+\z/, ""))
    super
  end

  def ellipse(point, r1, r2 = r1)
    x, y = map_to_absolute(point)
    log(op: "ellipse", x:, y:, rx: r1, ry: r2)
    super
  end

  def rounded_rectangle(point, width, height, radius)
    x, y = map_to_absolute(point)
    log(op: "rrect", x:, y:, w: width, h: height, r: radius)
    super
  end

  def image(file, options = {})
    x, y = map_to_absolute(options[:at])
    log(op: "image", x:, y:, w: options[:width], h: options[:height])
    super
  end

  def create_stamp(name)
    @in_stamp = true
    super
  ensure
    @in_stamp = false
  end

  private

  # スタンプ内は貼り付け位置の分だけずらす
  def log(entry)
    if @in_stamp
      entry[:x] += NotificationPdf::PostPdf::STAMP_AT[0]
      entry[:y] += NotificationPdf::PostPdf::STAMP_AT[1]
      entry[:red] = true
    end
    DrawLog.ops << entry.transform_values { |v| v.is_a?(Float) ? v.round(4) : v }
  end
end
NotificationPdf::PostPdf.prepend(DrawLog)

base = { myname: "山田太郎", stamp: "山田", old: 14, fromdate: "2026-12-19", todate: "2027-03-01",
         yourname: "お母さん", getup: "necessary", cleanup: "unnecessary", remark: "" }
variants = {
  "stamp0" => { stamp: "" },
  "stamp1" => { stamp: "林", getup: "consultation", cleanup: "consultation" },
  "stamp2" => {},
  "stamp3" => { stamp: "佐々木", getup: "unnecessary", cleanup: "necessary" },
  "stamp4" => { stamp: "山田太郎" },
  "latin1" => { stamp: "A", myname: "Al", yourname: "Mom", old: 9 },
  "latin2" => { stamp: "AB", myname: "Alexander", yourname: "Mom & Dad" },
  "latin3" => { stamp: "Tom", remark: "I will clean my room, but only when I want to - please knock before you come in. Thank you for understanding!" },
  "latin4" => { stamp: "Andy", remark: "Supercalifragilisticexpialidocious-and-pneumonoultramicroscopicsilicovolcanoconiosis" },
  "kana"   => { stamp: "さとう", remark: "ごはんは自分の部屋で食べます。" },
  "long"   => { remark: "反抗期の間は、部屋に入るときに必ずノックをしてください。" * 4 },
  "lines"  => { remark: "一行目\n\n三行目 スペースのあとに長い文章が続くとどこで折り返すのかを確認するための文章です\n- 箇条書き\n末尾" },
  "many"   => { remark: (1..9).map { |i| "#{i}行目" }.join("\n") },
}

cases = %w[ja en zh].flat_map do |locale|
  I18n.locale = locale
  variants.map do |name, over|
    input = base.merge(over)
    form = RecordsForm.new(input)
    raise "#{name}: #{form.errors.full_messages}" unless form.valid?

    DrawLog.ops.clear
    NotificationPdf::PostPdf.new(form).render
    { name: "#{locale}-#{name}", locale:, today: Date.current.iso8601, input:, ops: DrawLog.ops.dup }
  end
end

fonts = { "light" => "SourceHanSans-Light.ttc", "bold" => "SourceHanSans-Bold.ttc", "heavy" => "SourceHanSans-Heavy.ttc", "stamp" => "YujiSyuku-Regular.ttf" }
pdf = Prawn::Document.new
metrics = fonts.transform_values do |file|
  f = pdf.font(Rails.root.join("app/assets/fonts", file).to_s)
  %i[ascender descender line_gap].map { |k| f.instance_variable_get("@#{k}") } + [f.instance_variable_get(:@has_kerning_data)]
end
path = Rails.root.join("site/test/fixtures/rails-draw-ops.json")
path.write(JSON.pretty_generate(metrics:, cases:) + "\n")
puts "#{cases.size} cases", metrics.inspect
