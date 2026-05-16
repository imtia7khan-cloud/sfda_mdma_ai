!macro customPostInstall
  ; Run PostgreSQL setup script
  nsExec::ExecToLog 'powershell.exe -ExecutionPolicy Bypass -File "$INSTDIR\resources\install_postgresql.ps1" -Silent'
  Pop $0
  ${If} $0 != 0
    MessageBox MB_OK|MB_ICONEXCLAMATION "PostgreSQL setup exited with code $0. You may need to manually install PostgreSQL or check the log at $INSTDIR\resources\postgresql_install.log"
  ${EndIf}
!macroend
