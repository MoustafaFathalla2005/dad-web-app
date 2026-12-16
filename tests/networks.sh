#!/usr/bin/env bash
# Disposable network lab on the CI runner. The three namespaces have no uplink.
set -eu
for ns in pupil teacher router; do
  sudo ip netns add "bayan-$ns"
  sudo ip -n "bayan-$ns" link set lo up
done
sudo ip netns exec bayan-router sysctl -qw net.ipv4.ip_forward=1
make_classroom() {
  local name="$1" subnet="$2"
  sudo ip link add "b-$name" type veth peer name "r-$name"
  sudo ip link set "b-$name" netns "bayan-$name"
  sudo ip link set "r-$name" netns bayan-router
  sudo ip -n "bayan-$name" addr add "10.79.$subnet.2/24" dev "b-$name"
  sudo ip -n "bayan-$name" link set "b-$name" up
  sudo ip -n bayan-router addr add "10.79.$subnet.1/24" dev "r-$name"
  sudo ip -n bayan-router link set "r-$name" up
  sudo ip -n "bayan-$name" route add default via "10.79.$subnet.1"
}
make_classroom pupil 11
make_classroom teacher 22
if [[ "${1:-}" == impaired ]]; then
  sudo ip netns exec bayan-router tc qdisc add dev r-teacher root netem delay 80ms 15ms loss 1%
  sudo ip netns exec bayan-router tc qdisc add dev r-pupil root netem delay 80ms 15ms loss 1%
fi
python tests/camera.py --netns
