package com.marvellous.MarvellousFullstackPortal.config;

import org.bson.types.ObjectId;
import org.springframework.boot.jackson.JacksonComponent;
import tools.jackson.core.JsonGenerator;
import tools.jackson.core.JsonParser;
import tools.jackson.core.JsonToken;
import tools.jackson.databind.DeserializationContext;
import tools.jackson.databind.SerializationContext;
import tools.jackson.databind.ValueDeserializer;
import tools.jackson.databind.ValueSerializer;

/**
 * Centralized JSON handling for MongoDB ObjectId values.
 *
 * Without this, Jackson treats ObjectId as a normal bean and writes
 * {"timestamp": ..., "date": ...} instead of the id itself.
 *
 * With this component registered (Spring Boot picks it up automatically and
 * adds it to the JsonMapper used by Spring MVC), EVERY ObjectId field in any
 * request or response - entity ids, batchId, facultyId, studentId,
 * referenceId, nested attendance records - is written and read as the
 * 24-character hexadecimal string, e.g. "675123456789abcdef123456".
 *
 * Only the JSON representation changes. Entities keep their ObjectId fields
 * and MongoDB keeps storing real ObjectIds (Spring Data MongoDB does not use
 * Jackson for persistence).
 */
@JacksonComponent
public class ObjectIdJacksonComponent
{
    // ObjectId -> "675123456789abcdef123456"
    public static class Serializer extends ValueSerializer<ObjectId>
    {
        @Override
        public void serialize(ObjectId value,
                              JsonGenerator generator,
                              SerializationContext context)
        {
            generator.writeString(value.toHexString());
        }
    }

    // "675123456789abcdef123456" -> ObjectId
    public static class Deserializer extends ValueDeserializer<ObjectId>
    {
        @Override
        public ObjectId deserialize(JsonParser parser,
                                    DeserializationContext context)
        {
            if (parser.currentToken() != JsonToken.VALUE_STRING)
            {
                // Numbers, objects, arrays, booleans are not valid ObjectIds
                return (ObjectId) context.handleUnexpectedToken(
                        ObjectId.class, parser);
            }

            String value = parser.getString().trim();

            if (!ObjectId.isValid(value))
            {
                // Results in HTTP 400 (same status as before for bad ids)
                return (ObjectId) context.handleWeirdStringValue(
                        ObjectId.class,
                        value,
                        "not a valid 24-character hexadecimal ObjectId");
            }

            return new ObjectId(value);
        }
    }
}
