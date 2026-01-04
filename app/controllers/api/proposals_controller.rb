module Api
  class ProposalsController < ApplicationController
    # POST /api/safes/:safe_address/proposals
    def create
      safe = Safe.find_by!(address: params[:safe_address].downcase)

      to_address = params[:to]&.downcase
      value = params[:value]
      data = params[:data] || '0x'
      operation = params[:operation] || 0
      creator_address = params[:creator_address]&.downcase

      return render json: { error: 'to and value are required' }, status: :bad_request unless to_address && value

      # Fetch current nonce from blockchain
      safe_service = GnosisSafeService.new(safe.address)
      nonce = safe_service.fetch_nonce

      # Generate safe transaction hash
      hash_service = SafeTxHashService.new(
        safe_address: safe.address,
        to: to_address,
        value: value,
        data: data,
        operation: operation,
        nonce: nonce
      )

      safe_tx_hash = hash_service.generate_hash
      eip712_data = hash_service.eip712_data

      proposal = safe.proposals.new(
        to_address: to_address,
        value: value,
        data: data,
        operation: operation,
        nonce: nonce,
        safe_tx_hash: safe_tx_hash,
        creator_address: creator_address,
        status: 'pending'
      )

      if proposal.save
        render json: proposal_response(proposal).merge(eip712_data: eip712_data), status: :created
      else
        render json: { errors: proposal.errors.full_messages }, status: :unprocessable_entity
      end
    rescue ActiveRecord::RecordNotFound
      render json: { error: 'Safe not found' }, status: :not_found
    rescue => e
      render json: { error: e.message }, status: :unprocessable_entity
    end

    # GET /api/safes/:safe_address/proposals
    def index
      safe = Safe.find_by!(address: params[:safe_address].downcase)
      proposals = safe.proposals.includes(:signatures).order(created_at: :desc)

      render json: proposals.map { |proposal| proposal_list_response(proposal) }
    rescue ActiveRecord::RecordNotFound
      render json: { error: 'Safe not found' }, status: :not_found
    end

    # GET /api/proposals/:id
    def show
      proposal = Proposal.includes(:signatures, safe: :owners).find(params[:id])
      render json: proposal_detail_response(proposal)
    rescue ActiveRecord::RecordNotFound
      render json: { error: 'Proposal not found' }, status: :not_found
    end

    private

    def proposal_response(proposal)
      {
        id: proposal.id,
        safe_address: proposal.safe.address,
        to_address: proposal.to_address,
        value: proposal.value,
        data: proposal.data,
        operation: proposal.operation,
        nonce: proposal.nonce,
        safe_tx_hash: proposal.safe_tx_hash,
        status: proposal.status,
        creator_address: proposal.creator_address,
        created_at: proposal.created_at
      }
    end

    def proposal_list_response(proposal)
      proposal_response(proposal).merge(
        signatures_count: proposal.signatures.count,
        threshold: proposal.safe.threshold
      )
    end

    def proposal_detail_response(proposal)
      proposal_list_response(proposal).merge(
        signatures: proposal.signatures.map { |sig|
          {
            signer_address: sig.signer_address,
            signature: sig.signature,
            created_at: sig.created_at
          }
        },
        owners: proposal.safe.owners.map(&:address)
      )
    end
  end
end
