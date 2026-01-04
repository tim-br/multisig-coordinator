Rails.application.routes.draw do
  namespace :api do
    # Safe deployment preparation
    post 'safe_deployments/prepare', to: 'safe_deployments#prepare'

    # Safes
    resources :safes, only: [:create, :index], param: :address do
      member do
        get '/', action: :show
      end
      # Proposals for a specific Safe
      resources :proposals, only: [:create, :index]
    end

    # Proposals
    resources :proposals, only: [:show] do
      # Signatures for a proposal
      resources :signatures, only: [:create]
      # Execution
      post 'execute', to: 'executions#create'
      patch 'executed', to: 'executions#update'
    end
  end

  # Serve root path
  root to: 'application#fallback_index_html'

  # Catch-all route for React Router (serves index.html for non-API routes)
  get '*path', to: 'application#fallback_index_html', constraints: lambda { |req|
    req.path.exclude? 'rails/active_storage'
  }
end
