class CreateProposals < ActiveRecord::Migration[7.0]
  def change
    create_table :proposals do |t|
      t.references :safe, null: false, foreign_key: true
      t.string :to_address, null: false
      t.string :value, null: false
      t.string :data, default: '0x'
      t.integer :operation, default: 0
      t.integer :nonce, null: false
      t.string :safe_tx_hash, null: false
      t.string :status, null: false, default: 'pending'
      t.string :executed_tx_hash
      t.string :creator_address

      t.timestamps
    end

    add_index :proposals, :safe_tx_hash, unique: true
  end
end
