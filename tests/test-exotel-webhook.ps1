$payload = @{
  CallSid = "demo-exotel-$([DateTimeOffset]::UtcNow.ToUnixTimeSeconds())"
  Status = 'completed'
  From = '+919000000000'
  Direction = 'inbound'
  ConversationDuration = '28'
  RecordingUrl = ''
  DateCreated = (Get-Date).AddMinutes(-1).ToString('yyyy-MM-dd HH:mm:ss')
  DateUpdated = (Get-Date).ToString('yyyy-MM-dd HH:mm:ss')
}
Invoke-RestMethod -Method Post -Uri 'http://localhost:5000/api/webhooks/exotel' -ContentType 'application/x-www-form-urlencoded' -Body $payload
