#!/usr/bin/env bash
# Connect to the instance via SSM Session Manager.
# Usage:
#   scripts/ssm.sh                    # shell
#   scripts/ssm.sh port [local-port]  # forward localhost:<local-port> (default 50021) -> instance:50021
set -euo pipefail

id=$(aws cloudformation describe-stacks --stack-name VoiceVoxEngineCdkStack \
  --query "Stacks[0].Outputs[?OutputKey=='InstanceId'].OutputValue" --output text)

case "${1:-shell}" in
  shell) exec aws ssm start-session --target "$id" ;;
  port)
    exec aws ssm start-session --target "$id" --document-name AWS-StartPortForwardingSession \
      --parameters "{\"portNumber\":[\"50021\"],\"localPortNumber\":[\"${2:-50021}\"]}" ;;
  *) echo "usage: $0 [shell|port [local-port]]" >&2; exit 1 ;;
esac
