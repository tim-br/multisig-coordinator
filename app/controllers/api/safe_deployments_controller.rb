module Api
  class SafeDeploymentsController < ApplicationController
    # POST /api/safe_deployments/prepare
    def prepare
      owners = params[:owners]
      threshold = params[:threshold]

      return render json: { error: 'owners and threshold are required' }, status: :bad_request unless owners && threshold

      # Validate owners
      unless owners.is_a?(Array) && owners.all? { |addr| addr.match?(/\A0x[a-fA-F0-9]{40}\z/) }
        return render json: { error: 'Invalid owner addresses' }, status: :bad_request
      end

      # Validate threshold
      unless threshold.to_i > 0 && threshold.to_i <= owners.length
        return render json: { error: 'Invalid threshold' }, status: :bad_request
      end

      # Return deployment info for frontend
      render json: {
        safe_factory_address: '0xa6B71E26C5e0845f74c812102Ca7114b6a896AB2', # Sepolia Safe Factory
        safe_singleton_address: '0xd9Db270c1B5E3Bd161E8c8503c55cEABeE709552', # Sepolia Safe v1.3.0
        fallback_handler: '0xf48f2B2d2a534e402487b3ee7C18c33Aec0Fe5e4', # Sepolia CompatibilityFallbackHandler
        owners: owners.map(&:downcase),
        threshold: threshold.to_i,
        chain_id: ENV.fetch('CHAIN_ID', '11155111').to_i
      }
    end
  end
end
