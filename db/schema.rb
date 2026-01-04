# This file is auto-generated from the current state of the database. Instead
# of editing this file, please use the migrations feature of Active Record to
# incrementally modify your database, and then regenerate this schema definition.
#
# This file is the source Rails uses to define your schema when running `bin/rails
# db:schema:load`. When creating a new database, `bin/rails db:schema:load` tends to
# be faster and is potentially less error prone than running all of your
# migrations from scratch. Old migrations may fail to apply correctly if those
# migrations use external dependencies or application code.
#
# It's strongly recommended that you check this file into your version control system.

ActiveRecord::Schema[7.0].define(version: 2026_01_04_003936) do
  create_table "owners", force: :cascade do |t|
    t.integer "safe_id", null: false
    t.string "address", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["safe_id", "address"], name: "index_owners_on_safe_id_and_address", unique: true
    t.index ["safe_id"], name: "index_owners_on_safe_id"
  end

  create_table "proposals", force: :cascade do |t|
    t.integer "safe_id", null: false
    t.string "to_address", null: false
    t.string "value", null: false
    t.string "data", default: "0x"
    t.integer "operation", default: 0
    t.integer "nonce", null: false
    t.string "safe_tx_hash", null: false
    t.string "status", default: "pending", null: false
    t.string "executed_tx_hash"
    t.string "creator_address"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["safe_id"], name: "index_proposals_on_safe_id"
    t.index ["safe_tx_hash"], name: "index_proposals_on_safe_tx_hash", unique: true
  end

  create_table "safes", force: :cascade do |t|
    t.string "address", null: false
    t.integer "chain_id", default: 11155111, null: false
    t.integer "threshold", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["address"], name: "index_safes_on_address", unique: true
  end

  create_table "signatures", force: :cascade do |t|
    t.integer "proposal_id", null: false
    t.string "signer_address", null: false
    t.string "signature", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["proposal_id", "signer_address"], name: "index_signatures_on_proposal_id_and_signer_address", unique: true
    t.index ["proposal_id"], name: "index_signatures_on_proposal_id"
  end

  add_foreign_key "owners", "safes"
  add_foreign_key "proposals", "safes"
  add_foreign_key "signatures", "proposals"
end
