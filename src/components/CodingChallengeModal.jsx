import React, { useState } from "react";
import { X, Play, Terminal, Code2, CheckCircle2, AlertCircle } from "lucide-react";
import { api } from "../utils/api";

const PROBLEMS = [
  {
    id: "two-sum",
    title: "Two Sum (Array & HashMap)",
    difficulty: "Easy",
    prompt: "Given an array of integers nums and an integer target, print indices of the two numbers such that they add up to target.",
    starter: {
      javascript: `function twoSum(nums, target) {\n  const map = new Map();\n  for (let i = 0; i < nums.length; i++) {\n    const comp = target - nums[i];\n    if (map.has(comp)) return [map.get(comp), i];\n    map.set(nums[i], i);\n  }\n  return [];\n}\n\nconsole.log(JSON.stringify(twoSum([2, 7, 11, 15], 9)));`,
      python: `def two_sum(nums, target):\n    seen = {}\n    for i, n in enumerate(nums):\n        if target - n in seen:\n            return [seen[target - n], i]\n        seen[n] = i\n    return []\n\nprint(two_sum([2, 7, 11, 15], 9))`,
      java: `import java.util.*;\npublic class Main {\n  public static void main(String[] args) {\n    int[] nums = {2, 7, 11, 15};\n    int target = 9;\n    Map<Integer, Integer> map = new HashMap<>();\n    for (int i = 0; i < nums.length; i++) {\n      if (map.containsKey(target - nums[i])) {\n        System.out.println("[" + map.get(target - nums[i]) + ", " + i + "]");\n        return;\n      }\n      map.put(nums[i], i);\n    }\n  }\n}`,
      cpp: `#include <iostream>\n#include <vector>\n#include <unordered_map>\nusing namespace std;\nint main() {\n  vector<int> nums = {2, 7, 11, 15};\n  int target = 9;\n  unordered_map<int, int> mp;\n  for (int i = 0; i < (int)nums.size(); i++) {\n    if (mp.count(target - nums[i])) {\n      cout << "[" << mp[target - nums[i]] << ", " << i << "]\\n";\n      return 0;\n    }\n    mp[nums[i]] = i;\n  }\n  return 0;\n}`
    }
  },
  {
    id: "palindrome",
    title: "Valid Palindrome Check",
    difficulty: "Easy",
    prompt: "Check whether a given string is a palindrome ignoring non-alphanumeric characters and case.",
    starter: {
      javascript: `function isPalindrome(s) {\n  const clean = s.toLowerCase().replace(/[^a-z0-9]/g, "");\n  return clean === clean.split("").reverse().join("");\n}\nconsole.log(isPalindrome("A man, a plan, a canal: Panama"));`,
      python: `import re\ndef is_palindrome(s):\n    clean = re.sub(r'[^a-z0-9]', '', s.lower())\n    return clean == clean[::-1]\n\nprint(is_palindrome("A man, a plan, a canal: Panama"))`,
      java: `public class Main {\n  public static void main(String[] args) {\n    String s = "A man, a plan, a canal: Panama".toLowerCase().replaceAll("[^a-z0-9]", "");\n    String rev = new StringBuilder(s).reverse().toString();\n    System.out.println(s.equals(rev));\n  }\n}`,
      cpp: `#include <iostream>\n#include <string>\n#include <cctype>\nusing namespace std;\nint main() {\n  string s = "A man, a plan, a canal: Panama", c;\n  for (char ch : s) if (isalnum(ch)) c += tolower(ch);\n  string r(c.rbegin(), c.rend());\n  cout << (c == r ? "true" : "false") << "\\n";\n  return 0;\n}`
    }
  }
];

export default function CodingChallengeModal({ onClose }) {
  const [problemIdx, setProblemIdx] = useState(0);
  const [language, setLanguage] = useState("javascript");
  const problem = PROBLEMS[problemIdx];
  const [code, setCode] = useState(problem.starter.javascript);
  const [running, setRunning] = useState(false);
  const [output, setOutput] = useState(null);

  const handleProblemChange = (idx) => {
    setProblemIdx(idx);
    setCode(PROBLEMS[idx].starter[language]);
    setOutput(null);
  };

  const handleLanguageChange = (lang) => {
    setLanguage(lang);
    setCode(problem.starter[lang]);
    setOutput(null);
  };

  const handleRunCode = async () => {
    setRunning(true);
    setOutput(null);
    try {
      const res = await api.runCode({ language, sourceCode: code });
      setOutput({
        ok: !res.stderr,
        status: res.status,
        text: res.stderr ? res.stderr : res.stdout || "(No output)",
        time: res.time
      });
    } catch (err) {
      setOutput({
        ok: false,
        status: "Compiler Offline / Worker Not Deployed",
        text: `${err.message}. Start the Cloudflare Worker (\`cd worker && npm run dev\`) to execute via Judge0.`,
        time: "0.00"
      });
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="fade-in overlay-drawer" style={{ zIndex: 108 }} onClick={onClose}>
      <div className="overlay-drawer-card" style={{ maxWidth: 780 }} onClick={(e) => e.stopPropagation()}>
        <div style={{ background: "var(--header-bg)", padding: "14px 18px", display: "flex", justifyContent: "space-between", alignItems: "center", color: "#FFFFFF" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Code2 size={18} />
            <div>
              <h2 style={{ fontSize: 15.5, fontWeight: 800, margin: 0 }}>Coding Challenge &amp; Compiler</h2>
              <p style={{ fontSize: 11, color: "rgba(255,255,255,0.85)", margin: 0 }}>Powered by Judge0 Execution API</p>
            </div>
          </div>
          <button onClick={onClose} style={{ background: "rgba(255,255,255,0.18)", border: "none", width: 30, height: 30, borderRadius: 999, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
            <X size={16} color="#FFFFFF" />
          </button>
        </div>

        <div style={{ flex: 1, overflowY: "auto", padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
          {/* Problem & Language Selector */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {PROBLEMS.map((p, idx) => (
                <button
                  key={p.id}
                  onClick={() => handleProblemChange(idx)}
                  className="action-btn"
                  style={{
                    padding: "6px 12px",
                    borderRadius: 999,
                    border: `1px solid ${problemIdx === idx ? "var(--primary)" : "var(--border-color)"}`,
                    background: problemIdx === idx ? "var(--primary)" : "#FFFFFF",
                    color: problemIdx === idx ? "#FFFFFF" : "var(--text-main)",
                    fontSize: 11.5,
                    fontWeight: 700
                  }}
                >
                  {p.title}
                </button>
              ))}
            </div>

            <select
              value={language}
              onChange={(e) => handleLanguageChange(e.target.value)}
              style={{ padding: "6px 12px", borderRadius: 10, border: "1px solid var(--border-color)", fontSize: 12, fontWeight: 700, background: "#FFFFFF", color: "var(--text-main)" }}
            >
              <option value="javascript">JavaScript (Node)</option>
              <option value="python">Python 3</option>
              <option value="java">Java</option>
              <option value="cpp">C++ (GCC)</option>
            </select>
          </div>

          <div style={{ background: "#FFFFFF", border: "1px solid var(--border-color)", borderRadius: 12, padding: 12 }}>
            <span style={{ fontSize: 10, fontWeight: 700, background: "var(--primary-light)", color: "var(--primary)", padding: "2px 8px", borderRadius: 999 }}>
              {problem.difficulty}
            </span>
            <p style={{ fontSize: 12, color: "var(--text-body)", margin: "6px 0 0", lineHeight: 1.4 }}>{problem.prompt}</p>
          </div>

          <textarea
            value={code}
            onChange={(e) => setCode(e.target.value)}
            rows={11}
            spellCheck={false}
            style={{
              width: "100%",
              padding: 12,
              borderRadius: 12,
              border: "1px solid #1F2937",
              background: "#111827",
              color: "#E5E7EB",
              fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
              fontSize: 12.5,
              lineHeight: 1.5,
              outline: "none"
            }}
          />

          {output && (
            <div style={{ background: output.ok ? "#F0FDF4" : "#FEF2F2", border: `1px solid ${output.ok ? "#BBF7D0" : "#FECACA"}`, borderRadius: 12, padding: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                <span style={{ fontSize: 11.5, fontWeight: 800, color: output.ok ? "var(--green)" : "var(--red)", display: "flex", alignItems: "center", gap: 5 }}>
                  {output.ok ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
                  {output.status}
                </span>
                <span style={{ fontSize: 10.5, color: "var(--text-faint)" }}>Time: {output.time}s</span>
              </div>
              <pre style={{ margin: 0, fontSize: 12, fontFamily: "monospace", whiteSpace: "pre-wrap", color: "var(--text-main)" }}>
                {output.text}
              </pre>
            </div>
          )}
        </div>

        <div style={{ background: "#FFFFFF", padding: "12px 16px", borderTop: "1px solid var(--border-color)", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
          <span style={{ fontSize: 11, color: "var(--text-faint)", display: "flex", alignItems: "center", gap: 4 }}>
            <Terminal size={13} /> Executes securely via Judge0 sandbox
          </span>
          <button
            onClick={handleRunCode}
            disabled={running}
            className="action-btn"
            style={{ background: "var(--primary)", color: "#FFFFFF", border: "none", borderRadius: 10, padding: "9px 18px", fontSize: 12.5, fontWeight: 800, display: "flex", alignItems: "center", gap: 6, opacity: running ? 0.7 : 1 }}
          >
            <Play size={13} fill="#FFFFFF" /> {running ? "Running..." : "Run Code"}
          </button>
        </div>
      </div>
    </div>
  );
}
