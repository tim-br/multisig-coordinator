class Signature < ApplicationRecord
  belongs_to :proposal

  validates :signer_address, presence: true, format: { with: /\A0x[a-fA-F0-9]{40}\z/, message: "must be a valid Ethereum address" }
  validates :signature, presence: true, format: { with: /\A0x[a-fA-F0-9]+\z/, message: "must be a valid hex signature" }
  validates :signer_address, uniqueness: { scope: :proposal_id }

  validate :signer_must_be_owner

  after_create :update_proposal_status

  private

  def signer_must_be_owner
    return unless proposal && signer_address

    safe = proposal.safe
    unless safe.owners.exists?(address: signer_address)
      errors.add(:signer_address, "must be an owner of the safe")
    end
  end

  def update_proposal_status
    proposal.update_status!
  end
end
