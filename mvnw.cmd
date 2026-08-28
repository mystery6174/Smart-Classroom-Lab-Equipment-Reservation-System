@echo off
@REM ----------------------------------------------------------------------------
@REM Smart Classroom & Lab Equipment Reservation System Maven Wrapper Script
@REM ----------------------------------------------------------------------------

setlocal enabledelayedexpansion

set "DIRNAME=%~dp0"
if "%DIRNAME%" == "" set "DIRNAME=."

@REM 1. Set JAVA_HOME if not set or invalid
if not exist "%JAVA_HOME%\bin\java.exe" (
    if exist "C:\Program Files\Android\Android Studio\jbr\bin\java.exe" (
        set "JAVA_HOME=C:\Program Files\Android\Android Studio\jbr"
    ) else if exist "C:\Program Files\Java\jdk-21\bin\java.exe" (
        set "JAVA_HOME=C:\Program Files\Java\jdk-21"
    )
)

set "PATH=%JAVA_HOME%\bin;%PATH%"

@REM 2. Determine Maven executable
set "MAVEN_CMD=mvn"

if exist "%DIRNAME%\.mvn\apache-maven-3.9.6\bin\mvn.cmd" (
    set "MAVEN_CMD=%DIRNAME%\.mvn\apache-maven-3.9.6\bin\mvn.cmd"
)

where mvn >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    if exist "%DIRNAME%\.mvn\apache-maven-3.9.6\bin\mvn.cmd" (
        set "MAVEN_CMD=%DIRNAME%\.mvn\apache-maven-3.9.6\bin\mvn.cmd"
    )
)

echo ========================================================
echo Running Maven with JAVA_HOME: "%JAVA_HOME%"
echo Using Maven executable: "%MAVEN_CMD%"
echo ========================================================

"%MAVEN_CMD%" %*
exit /b %ERRORLEVEL%
