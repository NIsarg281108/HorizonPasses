param(
    [switch]$Backend,
    [switch]$Frontend
)

$ErrorActionPreference = "Stop"
$repositoryRoot = $PSScriptRoot

if ($Backend -and $Frontend) {
    throw "Choose only one child mode."
}

if ($Backend) {
    $javaCommand = $null
    if ($env:JAVA_HOME) {
        $javaFromJavaHome = Join-Path $env:JAVA_HOME "bin\java.exe"
        if (Test-Path $javaFromJavaHome) {
            $javaCommand = $javaFromJavaHome
        }
    }
    if (-not $javaCommand) {
        $pathJava = Get-Command java.exe -ErrorAction SilentlyContinue
        if ($pathJava) {
            $javaCommand = $pathJava.Source
        }
    }
    if (-not $javaCommand) {
        throw "Java 25 was not found. Set JAVA_HOME to a Java 25 JDK or add it to PATH."
    }

    $javaVersion = (& $javaCommand -version 2>&1 | Out-String)
    if ($javaVersion -notmatch 'version "25(?:\.|")') {
        throw "Java 25 is required. The selected Java executable reported: $javaVersion"
    }
    $env:JAVA_HOME = Split-Path -Parent (Split-Path -Parent $javaCommand)
    $env:Path = "$(Join-Path $env:JAVA_HOME 'bin');$env:Path"

    $maven = "C:\tools\apache-maven-3.9.9\bin\mvn.cmd"
    if (-not (Test-Path $maven)) {
        $mavenCommand = Get-Command mvn.cmd -ErrorAction SilentlyContinue
        if (-not $mavenCommand) {
            throw "Maven was not found. Install Maven or update this script with its path."
        }
        $maven = $mavenCommand.Source
    }

    $env:SPRING_PROFILES_ACTIVE = "dev"
    Set-Location (Join-Path $repositoryRoot "horizon-backend")
    & $maven spring-boot:run
    exit $LASTEXITCODE
}

if ($Frontend) {
    Set-Location $repositoryRoot
    if (-not (Test-Path (Join-Path $repositoryRoot "node_modules"))) {
        throw "Node dependencies are missing. Run 'npm.cmd install' in the repository folder first."
    }
    npm.cmd run dev
    exit $LASTEXITCODE
}

$managedRoots = @(
    Get-CimInstance -ClassName Win32_Process |
        Where-Object {
            $_.Name -ieq "powershell.exe" -and
            $_.CommandLine -and
            $_.CommandLine.IndexOf($PSCommandPath, [StringComparison]::OrdinalIgnoreCase) -ge 0 -and
            $_.CommandLine -match '(?:^|\s)-(Backend|Frontend)(?:\s|$)'
        }
)

if ($managedRoots.Count -gt 0) {
    $processes = @(Get-CimInstance -ClassName Win32_Process)
    $processIds = New-Object 'System.Collections.Generic.List[int]'
    $queuedIds = New-Object 'System.Collections.Generic.HashSet[int]'
    $queue = New-Object System.Collections.Queue

    foreach ($root in $managedRoots) {
        $rootId = [int]$root.ProcessId
        if ($queuedIds.Add($rootId)) {
            $queue.Enqueue($rootId)
        }
    }

    while ($queue.Count -gt 0) {
        $parentId = [int]$queue.Dequeue()
        $processIds.Add($parentId)
        foreach ($child in $processes | Where-Object { [int]$_.ParentProcessId -eq $parentId }) {
            $childId = [int]$child.ProcessId
            if ($queuedIds.Add($childId)) {
                $queue.Enqueue($childId)
            }
        }
    }

    $processIds.Reverse()
    foreach ($processId in $processIds) {
        Stop-Process -Id $processId -Force -ErrorAction SilentlyContinue
    }

    Write-Host "Horizon backend and frontend stopped."
    Start-Sleep -Seconds 2
    exit 0
}

$userEnvironmentVariables = @(
    "DB_PASSWORD",
    "TMDB_API_KEY",
    "RAZORPAY_KEY_ID",
    "RAZORPAY_KEY_SECRET",
    "UNSPLASH_ACCESS_KEY"
)
foreach ($name in $userEnvironmentVariables) {
    if (-not (Get-Item "Env:\$name" -ErrorAction SilentlyContinue)) {
        $storedValue = [Environment]::GetEnvironmentVariable(
            $name,
            [EnvironmentVariableTarget]::User
        )
        if ($storedValue) {
            Set-Item "Env:\$name" $storedValue
        }
    }
}
if (-not $env:DB_PASSWORD) {
    throw "Set DB_PASSWORD in your Windows user environment before starting Horizon."
}
$env:DB_USERNAME = "root"
$env:SPRING_PROFILES_ACTIVE = "dev"

$scriptPath = $PSCommandPath
$backendArguments = "-NoProfile -NoExit -ExecutionPolicy Bypass -File `"$scriptPath`" -Backend"
$frontendArguments = "-NoProfile -NoExit -ExecutionPolicy Bypass -File `"$scriptPath`" -Frontend"
Start-Process -FilePath "powershell.exe" -ArgumentList $backendArguments | Out-Null
Start-Process -FilePath "powershell.exe" -ArgumentList $frontendArguments | Out-Null

Write-Host "Started Horizon backend and frontend in separate windows."
Write-Host "Backend: http://localhost:8080  |  Frontend: http://localhost:3000"
Write-Host "Run this launcher again to stop both."
Start-Sleep -Seconds 3
