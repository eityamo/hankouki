require "test_helper"

class ContentSecurityPolicyTest < ActionDispatch::IntegrationTest
  test "初回アクセスでも nonce が空にならず、インラインスクリプトと一致する" do
    get "/"
    assert_response :success

    nonce = csp_nonce
    assert nonce.present?
    assert_includes response.headers["Content-Security-Policy"], "style-src 'self' https://fonts.googleapis.com 'nonce-#{nonce}'"

    scripts = css_select("script:not([src])")
    assert scripts.any?
    scripts.each { |script| assert_equal nonce, script["nonce"] }
  end

  test "同じセッションの画面遷移では nonce が変わらない" do
    get "/"
    first = csp_nonce
    get "/ja/terms"
    assert_equal first, csp_nonce
  end

  test "別のセッションでは nonce が異なる" do
    get "/"
    first = csp_nonce
    reset!
    get "/"
    assert_not_equal first, csp_nonce
  end

  private

  def csp_nonce
    response.headers["Content-Security-Policy"][/script-src[^;]*'nonce-([^']+)'/, 1]
  end
end
