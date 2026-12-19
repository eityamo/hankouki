require_relative "boot"

require "rails"
# 未使用の Active Storage / Action Mailbox / Action Text は読み込まない
# （config/storage.yml が不要になり、公開ルートや脆弱性の対象も減る）
require "active_record/railtie"
require "action_controller/railtie"
require "action_view/railtie"
require "action_mailer/railtie"
require "active_job/railtie"
require "action_cable/engine"
require "rails/test_unit/railtie"

# Require the gems listed in Gemfile, including any gems
# you've limited to :test, :development, or :production.
Bundler.require(*Rails.groups)

module HankoukiTodoke
  class Application < Rails::Application
    # Initialize configuration defaults for originally generated Rails version.
    config.load_defaults 8.1

    config.generators do |g|
      g.skip_routes true
      g.assets false
      g.helper false
      g.test_framework false
    end
    # Configuration for the application, engines, and railties goes here.
    #
    # These settings can be overridden in specific environments using the files
    # in config/environments, which are processed later.
    #
    # config.time_zone = "Central Time (US & Canada)"
    # config.eager_load_paths << Rails.root.join("extras")
    config.eager_load_paths += %W(#{Rails.root}/lib/pdf)

    # 動的エラーページ（ErrorsController で多言語対応）
    config.exceptions_app = self.routes

    # 言語ファイルのパス
    config.i18n.load_path += Dir[Rails.root.join('config/locales/**/*.{rb,yml}').to_s]
    # 使用する言語ファイル
    config.i18n.available_locales = %i(ja en zh)
    # 言語ファイルがない場合はエラーを出すか
    config.i18n.enforce_available_locales = true
    # デフォルトの言語
    config.i18n.default_locale = :ja
  end
end
