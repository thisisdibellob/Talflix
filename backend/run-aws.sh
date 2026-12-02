#!/bin/zsh

set -e

cd "${0:A:h}"

export SPRING_PROFILES_ACTIVE='aws'
export ESCAPE_MAP_AUTO_SYNC='false'
export ESCAPE_MAP_DATA_DIRECTORY='/opt/talflix/data'
export AWS_PROFILE='talflix-dev'
export AWS_REGION='ap-northeast-2'

if ! aws sts get-caller-identity \
    --profile "$AWS_PROFILE" \
    >/dev/null 2>&1; then
  echo 'AWS 로그인이 필요합니다. 브라우저 로그인을 시작합니다.'
  aws login \
      --profile "$AWS_PROFILE" \
      --region "$AWS_REGION"
fi

exec ./gradlew bootRun --args="--spring.datasource.hikari.data-source-properties.awsProfile=${AWS_PROFILE} --spring.datasource.hikari.data-source-properties.allowAwsLoginSession=true"
