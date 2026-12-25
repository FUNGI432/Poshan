// components/Messages.tsx
import MessageBox from '@/components/messagebox';

export interface Message {
  role: 'user' | 'assistant';
  content: string;
}

interface MessagesProps {
  messages: Message[];
  isLoading: boolean;
}

const Messages = ({ messages, isLoading }: MessagesProps) => {
  return (
    <div className="space-y-6">
      {messages.map((message, index) => (
        <MessageBox 
          key={index}
          role={message.role}
          content={message.content}
        />
      ))}
    </div>
  );
};

export default Messages;