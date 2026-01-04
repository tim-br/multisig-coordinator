class CreateOwners < ActiveRecord::Migration[7.0]
  def change
    create_table :owners do |t|
      t.references :safe, null: false, foreign_key: true
      t.string :address, null: false

      t.timestamps
    end

    add_index :owners, [:safe_id, :address], unique: true
  end
end
