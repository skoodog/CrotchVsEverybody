# Chapter 02 original crowd dialogue. Run in the repository on Windows.
param([string]$Encoder='ffmpeg',[switch]$Poker)
$ErrorActionPreference='Stop'
$parts=Get-Content src/banter.json -Raw |ConvertFrom-Json
$destination=Join-Path (Get-Location).Path 'assets\bar'
if($Poker){$destination=Join-Path (Get-Location).Path 'temp\voices\sapi'}
[void][IO.Directory]::CreateDirectory($destination)
function Write-CommentaryTake([string]$Name,[string]$Text,[string]$Who,[int]$Rate){
 $v=New-Object -ComObject SAPI.SpVoice
 $voice=New-Object -ComObject SAPI.SpObjectToken
 $voice.SetId('HKEY_LOCAL_MACHINE\SOFTWARE\Microsoft\Speech_OneCore\Voices\Tokens\MSTTS_V110_enUS_'+$Who)
 $v.Voice=$voice
 $v.Rate=$Rate
 $stream=New-Object -ComObject SAPI.SpFileStream
 $path=Join-Path (Get-Location).Path ('temp\'+$Name+'.wav')
 $stream.Open($path,3,$false)
 $v.AudioOutputStream=$stream
 try{[void]$v.Speak($Text)}finally{$stream.Close()}
 & $Encoder -loglevel error -y -i $path -af "silenceremove=start_periods=1:start_duration=0.006:start_threshold=-48dB,highpass=f=75,lowpass=f=6700,acompressor=threshold=0.08:ratio=3:makeup=2" -ar 24000 -b:a 80k (Join-Path $destination ($Name+'.mp3'))
 if($LASTEXITCODE){throw $Name}
}
if($Poker){
 $scenes=Get-Content src/tableTalk.json -Raw | ConvertFrom-Json
 for($i=0;$i -lt $scenes.Count;$i++){
   for($j=0;$j -lt $scenes[$i].Count;$j++){
     $line=$scenes[$i][$j]
     $idx=$line[0]
     if($line[1]){Write-CommentaryTake ('felt'+$i+'_'+$j) $line[1] @('DavidM','MarkM','MarkM','ZiraM','DavidM','DavidM','MarkM','DavidM')[$idx] @(2,2,0,2,1,1,3,1)[$idx]}
   }
 }
 return
}
for($i=0;$i -lt $parts.heckles.Count;$i++){
 Write-CommentaryTake ('heckle'+$i) $parts.heckles[$i] @('DavidM','MarkM')[$i%2] ($i%3)
}
Write-CommentaryTake 'dispatch' $parts.dispatch 'ZiraM' 2
Write-CommentaryTake 'police' $parts.police 'DavidM' 1
Write-CommentaryTake 'ref' $parts.ref 'MarkM' 2
Write-CommentaryTake 'heroBar' $parts.hero 'DavidM' 0
foreach($word in @('hey','go','home','corn','boy','roll','vols')){
 foreach($who in @('MarkM','ZiraM')){Write-CommentaryTake ($word+$who) ($word+'!') $who 1}
}


foreach($id in @('ad0','ad1','ad2','after','yay','boo','catch','field','talk','thanks','fifth','invite')){
 $role=if($id -in @('talk','thanks','fifth','invite')){'ZiraM'}elseif($id -in @('catch','field','yay','boo')){'MarkM'}else{'DavidM'}
 Write-CommentaryTake $id $parts.$id $role 2
}
