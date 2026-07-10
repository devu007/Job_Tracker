package com.jobtracker;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

import java.util.TimeZone;

@SpringBootApplication
public class JobtrackerApplication {

    public static void main(String[] args) {
        // Run the whole app in UTC. Avoids the PostgreSQL driver sending a legacy
        // JVM zone id (e.g. "Asia/Calcutta") that the server rejects, and keeps
        // timestamp handling consistent across environments.
        TimeZone.setDefault(TimeZone.getTimeZone("UTC"));
        SpringApplication.run(JobtrackerApplication.class, args);
    }
}
