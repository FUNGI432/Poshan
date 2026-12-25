"use client";

import { useState } from "react";
import { Textarea } from "./ui/textarea";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { CornerDownLeft, Loader2 } from "lucide-react";
import Messages, { type Message } from "@/components/messages";

interface ChatComponentProps {
  reportData?: string | null;
}

const ChatComponent = ({ reportData }: ChatComponentProps) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const send = async () => {
    const question = input.trim();
    if (!question || isLoading) return;
    const next: Message[] = [...messages, { role: "user", content: question }];
    setMessages(next);
    setInput("");
    setError("");
    setIsLoading(true);
    try {
      const res = await fetch("/api/medichatgemini", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next, reportData: reportData || "" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMessages([...next, { role: "assistant", content: data.response }]);
    } catch (err) {
      setMessages(messages); // take the question back, so it can be sent again
      setInput(question);
      setError((err instanceof Error && err.message) || "Failed to send message. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full max-w-3xl mx-auto space-y-6 p-6 bg-white rounded-2xl shadow-lg border border-gray-200">
      {/* Header Section */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-gray-800">Chat Session</h2>
        <Badge
          variant={reportData ? "default" : "secondary"}
          className={`text-sm px-3 py-1 rounded-full ${
            reportData
              ? "bg-green-500 hover:bg-green-600 text-white"
              : "bg-gray-200 text-gray-600"
          }`}
        >
          {reportData ? "Report Loaded" : "No Report"}
        </Badge>
      </div>

      {/* Messages Section */}
      <div className="flex-1 overflow-auto rounded-lg border border-gray-200 bg-gray-50 p-4 max-h-[400px] scroll-smooth">
        {messages.length > 0 ? (
          <Messages messages={messages} isLoading={isLoading} />
        ) : (
          <div className="h-full flex items-center justify-center">
            <p className="text-sm text-gray-500">
              {reportData ? "Ask questions about your medical report" : "Ask a general medical question"}
            </p>
          </div>
        )}
      </div>

      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}

      {/* Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
        className="flex flex-col gap-2"
      >
        <Textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={reportData ? "Ask about your medical report..." : "Ask a general medical question..."}
          className="min-h-[100px] p-4 rounded-lg resize-none"
        />
        <Button
          type="submit"
          disabled={isLoading || input.trim() === ""}
          className="ml-auto"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Analyzing...
            </>
          ) : (
            <>
              Send Message
              <CornerDownLeft className="w-4 h-4 ml-2" />
            </>
          )}
        </Button>
      </form>
    </div>
  );
};

export default ChatComponent;
