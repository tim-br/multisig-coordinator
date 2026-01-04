class CreateSafes < ActiveRecord::Migration[7.0]
  def change
    create_table :safes do |t|
      t.string :address, null: false
      t.integer :chain_id, null: false, default: 11155111
      t.integer :threshold, null: false

      t.timestamps
    end

    add_index :safes, :address, unique: true
  end
end
