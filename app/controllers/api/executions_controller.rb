module Api
  class ExecutionsController < ApplicationController
    # POST /api/proposals/:proposal_id/execute
    def create
      proposal = Proposal.includes(:signatures, safe: :owners).find(params[:proposal_id])

      unless proposal.ready_for_execution?
        return render json: { error: 'Not enough signatures' }, status: :unprocessable_entity
      end

      # Sort signatures by signer address (required by Gnosis Safe)
      # Important: Must be sorted in ascending order by address
      sorted_signatures = proposal.signatures.sort_by do |sig|
        # Convert address to integer for proper sorting
        sig.signer_address.downcase.delete_prefix('0x').to_i(16)
      end

      Rails.logger.info "Sorted signers: #{sorted_signatures.map(&:signer_address).inspect}"

      # Pack signatures (concatenate without 0x prefix)
      # Each signature should be exactly 65 bytes (130 hex characters)
      packed_signatures = sorted_signatures.map do |sig|
        signature_hex = sig.signature.delete_prefix('0x')
        # Ensure signature is exactly 130 characters (65 bytes)
        raise "Invalid signature length for #{sig.signer_address}" if signature_hex.length != 130

        Rails.logger.info "Packing signature from #{sig.signer_address}: #{signature_hex}"
        signature_hex
      end.join

      Rails.logger.info "Final packed signatures length: #{packed_signatures.length} chars"

      response_data = {
        to: proposal.safe.address,
        safe_tx_hash: proposal.safe_tx_hash,
        transaction: {
          to: proposal.to_address,
          value: proposal.value,
          data: proposal.data,
          operation: proposal.operation,
          safeTxGas: '0',
          baseGas: '0',
          gasPrice: '0',
          gasToken: '0x0000000000000000000000000000000000000000',
          refundReceiver: '0x0000000000000000000000000000000000000000',
          nonce: proposal.nonce
        },
        signatures: "0x#{packed_signatures}"
      }

      render json: response_data
    rescue ActiveRecord::RecordNotFound
      render json: { error: 'Proposal not found' }, status: :not_found
    rescue => e
      render json: { error: e.message }, status: :unprocessable_entity
    end

    # PATCH /api/proposals/:proposal_id/executed
    def update
      proposal = Proposal.find(params[:proposal_id])
      tx_hash = params[:tx_hash]

      return render json: { error: 'tx_hash is required' }, status: :bad_request unless tx_hash

      if proposal.update(status: 'executed', executed_tx_hash: tx_hash)
        render json: { success: true, status: proposal.status }
      else
        render json: { errors: proposal.errors.full_messages }, status: :unprocessable_entity
      end
    rescue ActiveRecord::RecordNotFound
      render json: { error: 'Proposal not found' }, status: :not_found
    end
  end
end
