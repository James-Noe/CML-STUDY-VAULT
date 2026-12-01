# LAB-001 — Answers

## R1 — Path MTU
**Commands used:**
```
ping ip 10.0.3.102 df-bit size 1400 source Ethernet0/0


ping ip 10.0.3.102 df-bit size 1401 source Ethernet 0/0     

```
**Command output:**
```
Type escape sequence to abort.
Sending 5, 1400-byte ICMP Echos to 10.0.3.102, timeout is 2 seconds:
Packet sent with a source address of 10.0.1.1 
Packet sent with the DF bit set
!!!!!
Success rate is 100 percent (5/5), round-trip min/avg/max = 4/4/5 ms

Type escape sequence to abort.
Sending 5, 1401-byte ICMP Echos to 10.0.3.102, timeout is 2 seconds:
Packet sent with a source address of 10.0.1.1 
Packet sent with the DF bit set
M.M.M
Success rate is 0 percent (0/5)

```
**Explanation:**
The maximum frame size is 1400. This is proven by pings with df set failing at 1401. This is limited by R2 having a max MTU set to 1400 on E0/1. We know the pings with df-bit fail at 1401 since the respond contains alternating Ms and .s, Ms meaning: "fragmentation needed"
## R2 — Traceroute
**Commands used:**
```
R1# traceroute 10.0.3.102 source Ethernet0/0
PC1# traceroute 10.0.3.102
```
**Command output:**
```
R1# Type escape sequence to abort.
Tracing the route to 10.0.3.102
VRF info: (vrf in name/id, vrf out name/id)
  1 10.0.12.2 1 msec 2 msec 2 msec
  2 10.0.23.3 3 msec 3 msec 3 msec
  3 10.0.3.102 4 msec 3 msec 3 msec
PC1# traceroute to 10.0.3.102 (10.0.3.102), 30 hops max, 46 byte packets
 1  10.0.1.1 (10.0.1.1)  2.124 ms  1.823 ms  1.479 ms
 2  10.0.12.2 (10.0.12.2)  2.775 ms  3.113 ms  2.844 ms
 3  10.0.23.3 (10.0.23.3)  4.019 ms  4.195 ms  3.856 ms
 4  10.0.3.102 (10.0.3.102)  4.803 ms  5.182 ms  4.541 ms
```
**Explanation:**
The first line tells you how to abort the traceroute, which is ctrl+c in my terminal (could be ctrl + shift + 6 in other terminals)
The second line tells you what it is doing, specifically tracing the route to 10.0.3.102
The third line gives headers for VRF information, VRFs aren't went over yet so I'm not really sure what they are.
The fourth line shows the round-trip time for the three pings it sent to 10.0.3.102 with a ttl (time to live) of 1.
The fifth line shows the round-trip time for the three pings it sent to 10.0.3.102 with a ttl (time to live) of 2.
The sixth line shows the round-trip time for the three pings it sent to 10.0.3.102 with a ttl (time to live) of 3.
PC1 has one more hop because it needs to traverse through one more interface
## R3 — Conditional debug
**Commands used:**
```
access-list 100 permit icmp host 10.0.1.101 any
access-list 100 permit icmp any host 10.0.1.101
access-list 100 deny icmp any any 
debug ip packet 100
PC1#ping 10.255.0.2
PC2#ping 10.255.0.2
no debug ip packet 100
```
**Command output:**
```
IP packet debugging is on for access list 100
*Nov  1 21:24:58.953: IP: s=10.0.1.101 (Ethernet0/0), d=10.255.0.2 (nil), len 84, input feature, MCI Check(110), rtype 0, forus FALSE, sendself FALSE, mtu 0, fwdchk FALSE
*Nov  1 21:24:58.954: IP: s=10.0.1.101 (Ethernet0/0), d=10.255.0.2 (nil), len 84, rcvd 2
*Nov  1 21:24:58.954: IP: s=10.0.1.101 (Ethernet0/0), d=10.255.0.2 (nil), len 84, stop process pak for forus packet
*Nov  1 21:24:58.954: IP: tableid=0, s=10.0.1.101 (Ethernet0/0), d=10.255.0.2 (Loopback0) nexthop=10.255.0.2, routed via RIB
*Nov  1 21:24:58.954: IP: tableid=0, s=10.255.0.2 (local), d=10.0.1.101 (Ethernet0/0) nexthop=10.0.12.1, routed via FIB
*Nov  1 21:24:58.954: IP: s=10.255.0.2 (local), d=10.0.1.101
R2# (Ethernet0/0), len 84, sending
*Nov  1 21:24:58.954: IP: s=10.255.0.2 (local), d=10.0.1.101 (Ethernet0/0), len 84, sending full packet
IP packet debugging is off for access list 100
```
**Explanation:**
Not sure if one is needed, created ACL matching conditions set in requirement, enabled debug, tested from pc1 and pc2, only pc1's packets showed up, disabled debug
## R4 — Log reading
**Commands used:**
```
conf t
int e0/1
shutdown
*wait*
no shutdown
```
**Command output:**
```
*Nov  1 21:28:24.604: %LINK-5-CHANGED: Interface Ethernet0/1, changed state to administratively down
*Nov  1 21:28:25.604: %LINEPROTO-5-UPDOWN: Line protocol on Interface Ethernet0/1, changed state to down
*Nov  1 21:28:59.737: %LINK-3-UPDOWN: Interface Ethernet0/1, changed state to up
*Nov  1 21:29:00.737: %LINEPROTO-5-UPDOWN: Line protocol on Interface Ethernet0/1, changed state to up
```
**Explanation:**
First message: Facility- Link, Severity - 5 (Notification), Mneomic - Changed, Timestamp - Nov 1 21:28:24.604
Second Message: LineProto, 5 (Notification), Updown, Nov 1 21:28:25.604
Third Message: Link, 3 (Error), Updown, Nov 1 21:28:59.737
Fourth Message: Lineproto, 5 (Notification), Updown, Nov 1 21:29:00.737
## R5 — Remote access to R3
**Commands used:**
```
ip domain name veridian.example
ip ssh version 2
line vty 0 4
login local 
transport input ssh
crypto key generate rsa modulus 2048
R1# ssh -l admin 10.255.0.3
```
**Command output:**
```
The name for the keys will be: R3.veridian.example

% The key modulus size is 2048 bits

% Generating crypto RSA keys in background ...

*Nov  1 21:35:57.078: %CRYPTO_ENGINE-5-KEY_ADDITION: A key named R3.veridian.example has been generated or imported by crypto-engine
*Nov  1 21:35:57.079: %SSH-5-ENABLED: SSH 2.0 has been enabled
*Nov  1 21:35:57.878: %CRYPTO_ENGINE-5-KEY_ADDITION: A key named R3.veridian.example.server has been generated or imported by crypto-engine

Password:

R3#
```
**Explanation:**
Not sure that any is needed outside of the commands
## R6 — Time
**Commands used:**
```
R3:show ntp status
R2:show ntp status
R1:show ntp status
```
**Command output:**
```
R3#Clock is unsynchronized, stratum 16, no reference clock
nominal freq is 250.0000 Hz, actual freq is 250.0000 Hz, precision is 2**10
ntp uptime is 251300 (1/100 of seconds), resolution is 4000
reference time is 00000000.00000000 (00:00:00.000 UTC Mon Jan 1 1900)
clock offset is 0.0000 msec, root delay is 0.00 msec
root dispersion is 37.42 msec, peer dispersion is 0.00 msec
loopfilter state is 'NSET' (Never set), drift is 0.000000000 s/s
system poll interval is 64, never updated.


R2#Clock is synchronized, stratum 4, reference is 10.255.0.1     
nominal freq is 250.0000 Hz, actual freq is 250.0000 Hz, precision is 2**10
ntp uptime is 254900 (1/100 of seconds), resolution is 4000
reference time is EE922F6F.DE76CB18 (21:36:47.869 UTC Sun Nov 1 2026)
clock offset is 0.0000 msec, root delay is 3.00 msec
root dispersion is 10.65 msec, peer dispersion is 6.03 msec
loopfilter state is 'CTRL' (Normal Controlled Loop), drift is 0.000000000 s/s
system poll interval is 64, last update was 239 sec ago.

R1#Clock is synchronized, stratum 3, reference is 127.127.1.1    
nominal freq is 250.0000 Hz, actual freq is 250.0000 Hz, precision is 2**10
ntp uptime is 225800 (1/100 of seconds), resolution is 4000
reference time is EE923078.C45A1EC8 (21:41:12.767 UTC Sun Nov 1 2026)
clock offset is 0.0000 msec, root delay is 0.00 msec
root dispersion is 2.40 msec, peer dispersion is 1.20 msec
loopfilter state is 'CTRL' (Normal Controlled Loop), drift is 0.000000000 s/s
system poll interval is 16, last update was 15 sec ago.
```
**Explanation:**

## Q1
**Answer:**
Too much information would be processed by the device's CPU, causing possible crashes and human operator information overload
## Q2
**Answer:**
Pings to PC2 work at 1400, but not 1401 (with df bit set) because the path has R2's max mtu set to 1400, and not 1401, which is the lowest on the path.
M means fragmentation required, . means ping time out.
## Q3
**Answer:**
The severity levels are 3s and 5s. 5s are notifications, and 3s are errors. Why is because Cisco decided to package them like this. Usually lower severities are more severe, so it's intended to prioritize the reaction to them. 
Timing is important to get the correct series of event, which is useful to know how and why stuff failed. The leading * means the time has not been set externally (by NTP)
## Q4
**Answer:**
R1: Stratum 3 "ntp master 3"
R2: Stratum 4 Uses R1 as its source
R3 will not synchronize, the authentication key isn't trusted.
## Q5
**Answer:**
Transport input ssh matters because we dont want users logging in with telnet, or other transport protocols.
