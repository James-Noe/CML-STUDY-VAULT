# LAB-001 — Grading

## Review — 2026-11-02

Graded: `ANSWERS.md` (last saved 2026-11-01).

**Overall: B− (~72%).** Exam readiness B (one High, one Medium, the rest Low). Lab completion C+ (verification evidence missing for most requirements).

### 1. Would cost exam marks

- **High: IOS escape sequence (4.1).** You named Ctrl+C as the way to abort and Ctrl+Shift+6 only as a fallback. On IOS the escape sequence is **Ctrl+Shift+6** (Ctrl+^). Ctrl+C working in your CML terminal is a quirk of the client. If a question asks "which key sequence interrupts a ping/traceroute on a Cisco router?", Ctrl+C is the wrong-answer option.
- **Medium: how traceroute works (4.1).** You described each line as "the round-trip time for three pings sent with TTL n". IOS and Linux traceroute send **UDP probes** to high ports, not echo requests (Windows `tracert` uses ICMP). Each line is the router that returned **ICMP Time Exceeded (type 11)** when the TTL reached 0. The last line is the destination answering with **Port Unreachable (type 3 code 3)**. The address shown is the **ingress interface** of the router that replied. That is why R3 shows as 10.0.23.3 and not 10.255.0.3. Your commands were fine. The weak part is the mechanism, and "which ICMP message does traceroute rely on" or "which address appears for hop 2" questions would catch it.
- **Low: why PC1's trace has one more line (4.1).** "Traverse one more interface" is vague. The extra line is there because PC1's first hop is its default gateway R1 (10.0.1.1). R1's own traceroute starts at R2.
- **Low: "frame size" vs packet size (4.1).** The 1400-byte limit is the **IP MTU**: the whole IP packet, header included. It is not the frame size. The Ethernet frame would be 1414 bytes plus FCS.
- **Low: Q5 transport input (5.1.a).** The idea is right, but it's missing the reason. `login local` controls *who* can log in. `transport input` controls *which protocols* reach the VTY lines. Telnet is cleartext, so the credentials can be sniffed. With `transport input ssh`, Telnet is refused before any login prompt appears.
- **Low: Q1 debug filter (4.1).** CPU overload is the right idea. Add the "before" reason: output starts the moment the debug is enabled, so on a busy router you can lose the console or VTY session before you can type `undebug all`. Also send debug output to the buffer (`logging buffered`) rather than the console.
- **Low: Q3 severity "why" (4.1).** "Cisco decided" doesn't say why severity matters. Severity decides where a message is sent: `logging console|buffered|trap <level>` sends that level **and every more severe one (lower number)**. Your reading of `*` is close: it means the clock is not authoritative (not synchronised).

### 2. Gaps to study

- **Conditional debug as the exam means it (4.1).** The ACL-limited `debug ip packet` is the right workaround on this image. The exam's "conditional debug" is `debug condition interface <if>` / `debug condition ip <addr>`, checked with `show debug condition` and cleared with `undebug all`, which also removes the conditions. Know both. This is a lab-platform quirk: the exam expects `debug condition`.
- **Why transit traffic doesn't show in packet debugs (4.1).** CEF forwards transit packets without the CPU, so `debug ip packet` only sees traffic to or from the router itself. That's why PC1 had to ping R2.
- **The full syslog severity table 0–7 (4.1).** Emergency, Alert, Critical, Error, Warning, Notification, Informational, Debugging, and how a `logging trap 4` style filter behaves.
- **Timestamp markers (4.1 / 3.3.a).** A leading `*` means the clock is not authoritative. A leading `.` means it was synchronised but has lost its source.
- **Locating the MTU hop with evidence (Q2).** A 1401-byte DF ping to 10.0.23.2 succeeds because R2 delivers it locally. The same ping to 10.0.23.3 fails because R2 must forward it out Et0/1. The router that cannot forward the packet sends ICMP type 3 code 4 (`M`). The `.` in between is R2's ICMP unreachable rate limit, not loss on the wire.
- **SSH prerequisites (5.1.a).** RSA keys need a hostname and `ip domain name`. SSH v2 needs a modulus of at least 768 bits. Verify with `show ip ssh`.
- **VRFs.** Your guess ("not covered yet, not sure") is fine and doesn't count against you. VRFs are covered in Module 05 (LAB-031).

### 3. Already exam-ready

- `M` = fragmentation needed and `.` = timeout. 1400 succeeds and 1401 fails, limited by R2 Et0/1. All correct (4.1).
- ACL-limited debug is correct and was cleanly turned off. The extra `deny` line is harmless because the implicit deny already covers it (4.1).
- All four log messages are classified correctly: LINK-5, LINEPROTO-5, LINK-3, LINEPROTO-5 (4.1).
- The SSH config is complete and correct: domain name, RSA 2048, `ip ssh version 2`, `login local`, `transport input ssh` (5.1.a).
- Q4 is fully correct. R1 is stratum 3 (`ntp master 3`) and R2 is stratum 4. R3 never syncs because key 1 is not trusted (no `ntp trusted-key 1`) (3.3.a).

### 4. Lab adherence (still to do)

- **R1:** no sweep output (only two single sizes). Not yet shown: the 10.0.23.2 vs 10.0.23.3 evidence that locates the hop, or `show ip interface Ethernet0/1 | include MTU` on R2.
- **R2:** the R1 traceroute was sourced from Ethernet0/0. The lab asks for **Loopback0**. The hop-by-hop "which device sent it" explanation is missing.
- **R3:** no `show debugging` / `show debug condition` after turning debug off (V3).
- **R4:** `%SYS-5-CONFIG_I` was not recorded. PC1's ping/traceroute during the shutdown (expect `!H` from R2) and the recovery check were not captured (V4).
- **R5:** not yet shown: the Telnet-refused test, `show users` / `show ssh` on R3, `show ip ssh` (V5).
- **R6:** the explanation is empty. Not yet shown: `show ntp associations` (V6 needs R2's `*` entry). The optional `ntp trusted-key 1` on R3 was not done.
- **Q2:** the 10.0.23.2 vs 10.0.23.3 part is unanswered.
