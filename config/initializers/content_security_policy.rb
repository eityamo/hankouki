# Be sure to restart your server when you modify this file.

# Define an application-wide content security policy.
# See the Securing Rails Applications Guide for more information:
# https://guides.rubyonrails.org/security.html#content-security-policy-header

Rails.application.configure do
  config.content_security_policy do |policy|
    policy.default_src :self
    policy.script_src  :self, "https://www.googletagmanager.com"
    policy.style_src   :self, "https://fonts.googleapis.com"
    policy.font_src    :self, "https://fonts.gstatic.com"
    policy.img_src     :self, "https://www.googletagmanager.com"
    policy.connect_src :self, "https://www.google-analytics.com",
                              "https://*.google-analytics.com",
                              "https://www.googletagmanager.com"
    policy.object_src  :none
    policy.base_uri    :self
    policy.frame_ancestors :none
  end

  # セッション ID は初回アクセス時に空になるため、専用の乱数をセッションに保存して使う。
  # Turbo の画面遷移では最初のページの CSP が有効なままなので、リクエストごとには変えない。
  config.content_security_policy_nonce_generator = ->(request) { request.session[:csp_nonce] ||= SecureRandom.base64(16) }
  config.content_security_policy_nonce_directives = %w[script-src style-src]
end
