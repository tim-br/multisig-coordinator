module Api
  class SignaturesController < ApplicationController
    # POST /api/proposals/:proposal_id/signatures
    def create
      proposal = Proposal.includes(safe: :owners).find(params[:proposal_id])

      signer_address = params[:signer]&.downcase
      signature = params[:signature]

      return render json: { error: 'signer and signature are required' }, status: :bad_request unless signer_address && signature

      # Check if signer is an owner
      unless proposal.safe.owners.exists?(address: signer_address)
        return render json: { error: 'Signer is not an owner of this Safe' }, status: :forbidden
      end

      # Check if already signed
      if proposal.signatures.exists?(signer_address: signer_address)
        return render json: { error: 'Already signed by this address' }, status: :unprocessable_entity
      end

      sig = proposal.signatures.new(
        signer_address: signer_address,
        signature: signature
      )

      if sig.save
        render json: {
          success: true,
          status: proposal.reload.status,
          signatures_count: proposal.signatures.count,
          threshold: proposal.safe.threshold
        }, status: :created
      else
        render json: { errors: sig.errors.full_messages }, status: :unprocessable_entity
      end
    rescue ActiveRecord::RecordNotFound
      render json: { error: 'Proposal not found' }, status: :not_found
    rescue => e
      render json: { error: e.message }, status: :unprocessable_entity
    end
  end
end
