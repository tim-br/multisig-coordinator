class CreateSignatures < ActiveRecord::Migration[7.0]
  def change
    create_table :signatures do |t|
      t.references :proposal, null: false, foreign_key: true
      t.string :signer_address, null: false
      t.string :signature, null: false

      t.timestamps
    end

    add_index :signatures, [:proposal_id, :signer_address], unique: true
  end
end
