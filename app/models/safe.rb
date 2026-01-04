class Safe < ApplicationRecord
  has_many :owners, dependent: :destroy
  has_many :proposals, dependent: :destroy

  validates :address, presence: true, uniqueness: true, format: { with: /\A0x[a-fA-F0-9]{40}\z/, message: "must be a valid Ethereum address" }
  validates :chain_id, presence: true
  validates :threshold, presence: true, numericality: { greater_than: 0 }

  validate :threshold_not_greater_than_owners

  private

  def threshold_not_greater_than_owners
    if threshold.present? && owners.loaded? && threshold > owners.size
      errors.add(:threshold, "cannot be greater than number of owners")
    end
  end
end
