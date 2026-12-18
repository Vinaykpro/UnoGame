package com.vinaykpro.uno.redis;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.data.redis.listener.ChannelTopic;
import org.springframework.data.redis.listener.RedisMessageListenerContainer;
import org.springframework.data.redis.listener.adapter.MessageListenerAdapter;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;
import tools.jackson.databind.ObjectMapper;

@Configuration
public class RedisPubSubConfig {

    @Bean
    public ChannelTopic unoTopic() {
        return new ChannelTopic("uno-ws-events");
    }

    @Bean
    public RedisMessageListenerContainer redisListenerContainer(
            RedisConnectionFactory factory,
            MessageListenerAdapter adapter,
            ChannelTopic unoTopic) {
        RedisMessageListenerContainer container = new RedisMessageListenerContainer();
        container.setConnectionFactory(factory);
        container.addMessageListener(adapter, unoTopic);
        return container;
    }

    @Bean
    public MessageListenerAdapter listenerAdapter(RedisEventReceiver receiver) {
        return new MessageListenerAdapter(receiver, "handleMessage");
    }

    @Component
    public static class RedisEventReceiver {
        private final SimpMessagingTemplate messagingTemplate;
        private final ObjectMapper objectMapper;

        public RedisEventReceiver(SimpMessagingTemplate messagingTemplate, ObjectMapper objectMapper) {
            this.messagingTemplate = messagingTemplate;
            this.objectMapper = objectMapper;
        }

        public void handleMessage(String message, String channel) {
            try {
                RedisSocketEnvelope envelope = objectMapper.readValue(message, RedisSocketEnvelope.class);
                if (envelope.getUserId() != null) {
                    messagingTemplate.convertAndSendToUser(
                            envelope.getUserId(),
                            envelope.getDestination(),
                            envelope.getEvent()
                    );
                } else {
                    messagingTemplate.convertAndSend(
                            envelope.getDestination(),
                            envelope.getEvent()
                    );
                }
            } catch (Exception e) {
                System.err.println("Failed to forward Redis WS event: " + e.getMessage());
            }
        }
    }
}
