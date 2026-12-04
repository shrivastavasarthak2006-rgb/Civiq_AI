$payload = @{
  type = 'post_call_transcription'
  event_timestamp = [DateTimeOffset]::UtcNow.ToUnixTimeSeconds()
  data = @{
    agent_id = 'demo-agent'
    agent_name = 'CIVIQ AI Voice Assistant'
    conversation_id = "demo-conversation-$([DateTimeOffset]::UtcNow.ToUnixTimeSeconds())"
    status = 'done'
    transcript = @(
      @{ role = 'agent'; message = 'Namaste! Main CIVIQ AI hoon. Aapki kya query hai?'; time_in_call_secs = 0 },
      @{ role = 'user'; message = 'Mujhe loan app ke charges samajhne hain.'; time_in_call_secs = 4 },
      @{ role = 'agent'; message = 'Aap loan agreement aur lender ki details verify karein.'; time_in_call_secs = 9 }
    )
    metadata = @{
      start_time_unix_secs = [DateTimeOffset]::UtcNow.AddMinutes(-1).ToUnixTimeSeconds()
      call_duration_secs = 28
      phone_call = @{ from_number = '+919000000000'; to_number = 'CIVIQ Exotel Number' }
    }
    analysis = @{
      call_successful = 'success'
      transcript_summary = 'Caller asked about charges applied by a loan app. The assistant advised checking the loan agreement and verifying the lender details.'
    }
    conversation_initiation_client_data = @{
      dynamic_variables = @{ caller_name = 'Demo Caller'; caller_number = '+919000000000' }
    }
  }
} | ConvertTo-Json -Depth 12

Invoke-RestMethod -Method Post -Uri 'http://localhost:5000/api/webhooks/elevenlabs' -ContentType 'application/json' -Body $payload
