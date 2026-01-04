class Proposal < ApplicationRecord
  belongs_to :safe
  has_many :signatures, dependent: :destroy

  validates :to_address, presence: true, format: { with: /\A0x[a-fA-F0-9]{40}\z/, message: "must be a valid Ethereum address" }
  validates :value, presence: true
  validates :nonce, presence: true, numericality: { only_integer: true, greater_than_or_equal_to: 0 }
  validates :safe_tx_hash, presence: true, uniqueness: true
  validates :status, presence: true, inclusion: { in: %w[pending ready executed] }

  def ready_for_execution?
    status == 'ready' || signatures.count >= safe.threshold
  end

  def update_status!
    if signatures.count >= safe.threshold && status == 'pending'
      update!(status: 'ready')
    end
  end
end
