package com.yildiz.worker.config;

import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.DirectExchange;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.core.QueueBuilder;
import org.springframework.amqp.rabbit.config.SimpleRabbitListenerContainerFactory;
import org.springframework.amqp.rabbit.connection.ConnectionFactory;
import org.springframework.amqp.support.converter.Jackson2JsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RabbitMQConfig {

    public static final String EXCHANGE_NAME = "analiz-exchange";
    public static final String QUEUE_NAME = "analiz-kuyrugu";
    public static final String ROUTING_KEY = "analiz.geribildirm";

    public static final String DLX_EXCHANGE_NAME = "analiz-dlx-exchange";
    public static final String DLQ_QUEUE_NAME = "analiz-dlq";

    @Bean
    public DirectExchange analizExchange() {
        return new DirectExchange(EXCHANGE_NAME);
    }

    @Bean
    public Queue analizQueue() {
        return QueueBuilder.durable(QUEUE_NAME)
                .withArgument("x-dead-letter-exchange", DLX_EXCHANGE_NAME)
                .withArgument("x-dead-letter-routing-key", "analiz.dead")
                .build();
    }

    @Bean
    public Binding analizBinding(Queue analizQueue, DirectExchange analizExchange) {
        return BindingBuilder.bind(analizQueue).to(analizExchange).with(ROUTING_KEY);
    }

    // Dead Letter Exchange & Queue
    @Bean
    public DirectExchange dlxExchange() {
        return new DirectExchange(DLX_EXCHANGE_NAME);
    }

    @Bean
    public Queue dlqQueue() {
        return QueueBuilder.durable(DLQ_QUEUE_NAME).build();
    }

    @Bean
    public Binding dlqBinding(Queue dlqQueue, DirectExchange dlxExchange) {
        return BindingBuilder.bind(dlqQueue).to(dlxExchange).with("analiz.dead");
    }

    @Bean
    public MessageConverter jackson2JsonMessageConverter() {
        return new Jackson2JsonMessageConverter();
    }

    @Bean
    public SimpleRabbitListenerContainerFactory rabbitListenerContainerFactory(
            ConnectionFactory connectionFactory,
            MessageConverter jackson2JsonMessageConverter) {
        SimpleRabbitListenerContainerFactory factory = new SimpleRabbitListenerContainerFactory();
        factory.setConnectionFactory(connectionFactory);
        factory.setMessageConverter(jackson2JsonMessageConverter);
        factory.setDefaultRequeueRejected(false); // Failed messages go to DLQ, not re-queued infinitely
        return factory;
    }
}
