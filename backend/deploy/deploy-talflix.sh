#!/usr/bin/env bash

set -Eeuo pipefail

readonly DEPLOY_BUCKET="talflix-deploy-artifacts"
readonly AWS_REGION="ap-northeast-2"
readonly SERVICE_NAME="talflix"
readonly APP_DIR="/opt/talflix"
readonly APP_JAR="${APP_DIR}/talflix.jar"
readonly STAGED_JAR="${APP_DIR}/talflix.jar.new"
readonly BACKUP_JAR="${APP_DIR}/talflix.jar.previous"
readonly HEALTH_URL="http://127.0.0.1:8080/api/home"
readonly LOCK_FILE="/var/lock/talflix-deploy.lock"

if [[ "${EUID}" -ne 0 ]]; then
  echo "ERROR: this deployment script must run as root" >&2
  exit 1
fi

if [[ "$#" -ne 2 ]]; then
  echo "Usage: $0 <s3-object-key> <sha256>" >&2
  exit 1
fi

readonly S3_OBJECT_KEY="$1"
readonly EXPECTED_SHA256="${2,,}"

if [[ ! "${S3_OBJECT_KEY}" =~ ^backend/releases/[0-9a-fA-F]{40,64}/talflix\.jar$ ]]; then
  echo "ERROR: invalid deployment object key: ${S3_OBJECT_KEY}" >&2
  exit 1
fi

if [[ ! "${EXPECTED_SHA256}" =~ ^[0-9a-f]{64}$ ]]; then
  echo "ERROR: expected SHA-256 must contain exactly 64 hexadecimal characters" >&2
  exit 1
fi

for required_command in aws curl flock sha256sum systemctl; do
  if ! command -v "${required_command}" >/dev/null 2>&1; then
    echo "ERROR: required command not found: ${required_command}" >&2
    exit 1
  fi
done

exec 9>"${LOCK_FILE}"
if ! flock -n 9; then
  echo "ERROR: another Talflix deployment is already running" >&2
  exit 1
fi

mkdir -p "${APP_DIR}"
rm -f "${STAGED_JAR}"
trap 'rm -f "${STAGED_JAR}"' EXIT

echo "Downloading s3://${DEPLOY_BUCKET}/${S3_OBJECT_KEY}"
aws s3 cp \
  "s3://${DEPLOY_BUCKET}/${S3_OBJECT_KEY}" \
  "${STAGED_JAR}" \
  --region "${AWS_REGION}" \
  --only-show-errors

echo "Verifying JAR checksum"
printf '%s  %s\n' "${EXPECTED_SHA256}" "${STAGED_JAR}" | sha256sum --check --status

chown ec2-user:ec2-user "${STAGED_JAR}"
chmod 0644 "${STAGED_JAR}"

if [[ -f "${APP_JAR}" ]]; then
  cp --preserve=mode,ownership,timestamps "${APP_JAR}" "${BACKUP_JAR}"
fi

mv -f "${STAGED_JAR}" "${APP_JAR}"

echo "Restarting ${SERVICE_NAME}.service"
systemctl restart "${SERVICE_NAME}"

for attempt in $(seq 1 30); do
  if systemctl is-active --quiet "${SERVICE_NAME}" \
    && curl --fail --silent --show-error --max-time 5 "${HEALTH_URL}" >/dev/null; then
    echo "Deployment succeeded and health check passed"
    exit 0
  fi

  echo "Waiting for the application health check (${attempt}/30)"
  sleep 2
done

echo "ERROR: health check failed; restoring the previous JAR" >&2
journalctl -u "${SERVICE_NAME}" -n 80 --no-pager >&2 || true

if [[ ! -f "${BACKUP_JAR}" ]]; then
  echo "ERROR: no previous JAR is available for rollback" >&2
  exit 1
fi

cp --preserve=mode,ownership,timestamps "${BACKUP_JAR}" "${APP_JAR}"
systemctl restart "${SERVICE_NAME}"

for attempt in $(seq 1 30); do
  if systemctl is-active --quiet "${SERVICE_NAME}" \
    && curl --fail --silent --show-error --max-time 5 "${HEALTH_URL}" >/dev/null; then
    echo "Previous version restored successfully" >&2
    exit 1
  fi

  sleep 2
done

echo "ERROR: rollback completed, but the previous version also failed its health check" >&2
exit 1
