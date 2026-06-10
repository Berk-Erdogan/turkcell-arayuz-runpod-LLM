package com.yildiz.ingestion.config;

import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.DirectExchange;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.core.QueueBuilder;
import org.springframework.amqp.rabbit.connection.ConnectionFactory;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.amqp.support.converter.Jackson2JsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RabbitMQConfig {

    public static final String EXCHANGE_NAME = "analiz-exchange";
    public static final String QUEUE_NAME = "analiz-kuyrugu";
    public static final String ROUTING_KEY = "analiz.geribildirm";

    @Bean
    public DirectExchange analizExchange() {
        return new DirectExchange(EXCHANGE_NAME);
    }

    @Bean
    public Queue analizQueue() {
        return QueueBuilder.durable(QUEUE_NAME)
                .withArgument("x-dead-letter-exchange", "analiz-dlx-exchange")
                .withArgument("x-dead-letter-routing-key", "analiz.dead")
                .build();
    }

    @Bean
    public Binding analizBinding(Queue analizQueue, DirectExchange analizExchange) {
        return BindingBuilder.bind(analizQueue).to(analizExchange).with(ROUTING_KEY);
    }

    @Bean
    public MessageConverter jackson2JsonMessageConverter() {
        return new Jackson2JsonMessageConverter();
    }

    @Bean
    public RabbitTemplate rabbitTemplate(ConnectionFactory connectionFactory,
                                        MessageConverter jackson2JsonMessageConverter) {
        RabbitTemplate template = new RabbitTemplate(connectionFactory);
        template.setMessageConverter(jackson2JsonMessageConverter);
        return template;
    }
}
