module Api
  class SafesController < ApplicationController
    # POST /api/safes
    def create
      address = params[:address]&.downcase

      return render json: { error: 'Address is required' }, status: :bad_request unless address

      # Check if Safe already exists
      safe = Safe.find_by(address: address)
      return render json: safe_response(safe), status: :ok if safe

      # Fetch Safe info from blockchain
      safe_service = GnosisSafeService.new(address)
      safe_info = safe_service.fetch_safe_info

      # Create Safe and owners
      safe = Safe.new(
        address: address,
        threshold: safe_info[:threshold],
        chain_id: ENV.fetch('CHAIN_ID', '11155111').to_i
      )

      safe_info[:owners].each do |owner_address|
        safe.owners.build(address: owner_address.downcase)
      end

      if safe.save
        render json: safe_response(safe), status: :created
      else
        render json: { errors: safe.errors.full_messages }, status: :unprocessable_entity
      end
    rescue => e
      render json: { error: e.message }, status: :unprocessable_entity
    end

    # GET /api/safes/:address
    def show
      safe = Safe.find_by!(address: params[:address].downcase)
      render json: safe_response(safe)
    rescue ActiveRecord::RecordNotFound
      render json: { error: 'Safe not found' }, status: :not_found
    end

    # GET /api/safes
    def index
      safes = Safe.includes(:owners).all
      render json: safes.map { |safe| safe_response(safe) }
    end

    private

    def safe_response(safe)
      {
        id: safe.id,
        address: safe.address,
        chain_id: safe.chain_id,
        threshold: safe.threshold,
        owners: safe.owners.map(&:address),
        created_at: safe.created_at,
        updated_at: safe.updated_at
      }
    end
  end
end
