class ApplicationController < ActionController::API
  def fallback_index_html
    html = File.read(Rails.public_path.join('index.html'))
    render html: html.html_safe, layout: false
  end
end
