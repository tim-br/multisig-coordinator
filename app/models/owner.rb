class Owner < ApplicationRecord
  belongs_to :safe

  validates :address, presence: true, format: { with: /\A0x[a-fA-F0-9]{40}\z/, message: "must be a valid Ethereum address" }
  validates :address, uniqueness: { scope: :safe_id }
end
