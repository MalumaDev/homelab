# A git host over SSH for the tests of FR-G-05 (ssh-docker.test.ts): sshd and a bare repository, the user `git`
# allowed in with the key the test mounts at /keys; new host keys at every start, so that two containers on one
# address are a host whose key changed.
FROM debian:trixie-slim
RUN apt-get update \
  && apt-get install --yes --no-install-recommends openssh-server git \
  && rm -rf /var/lib/apt/lists/* \
  && useradd --create-home --shell /usr/bin/git-shell git \
  && usermod --password '*' git \
  && mkdir -p /run/sshd \
  && git init --bare --initial-branch=main /srv/repo.git \
  && chown -R git /srv/repo.git
CMD rm -f /etc/ssh/ssh_host_* && ssh-keygen -A \
  && install -d -o git -m 700 /home/git/.ssh \
  && install -o git -m 600 /keys/authorized_keys /home/git/.ssh/authorized_keys \
  && exec /usr/sbin/sshd -D -e
