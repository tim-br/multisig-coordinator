# Seed database with default Safe

# Default Safe address
DEFAULT_SAFE = '0xB067508394f983916a472628b732964410313518'

puts "Seeding database with default Safe..."

begin
  # Check if Safe already exists
  if Safe.exists?(address: DEFAULT_SAFE.downcase)
    puts "✓ Default Safe already exists"
  else
    # Fetch Safe info from blockchain
    safe_service = GnosisSafeService.new(DEFAULT_SAFE)
    safe_info = safe_service.fetch_safe_info

    # Create Safe
    safe = Safe.new(
      address: DEFAULT_SAFE.downcase,
      threshold: safe_info[:threshold],
      chain_id: ENV.fetch('CHAIN_ID', '11155111').to_i
    )

    # Add owners
    safe_info[:owners].each do |owner_address|
      safe.owners.build(address: owner_address.downcase)
    end

    if safe.save
      puts "✓ Created default Safe: #{DEFAULT_SAFE}"
      puts "  - Owners: #{safe.owners.count}"
      puts "  - Threshold: #{safe.threshold}"
    else
      puts "✗ Failed to create Safe: #{safe.errors.full_messages.join(', ')}"
    end
  end
rescue => e
  puts "✗ Error seeding Safe: #{e.message}"
  puts "  This is normal if RPC is unavailable or Safe doesn't exist"
end

puts "Seeding complete!"
