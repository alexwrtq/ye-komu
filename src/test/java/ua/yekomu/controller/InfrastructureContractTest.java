/**
 * OWNER: DEV 1 — Backend
 * TASK: BE-01
 * STATUS: READY
 * RESPONSIBILITIES: verify actual stub contracts, input validation and SPA routing.
 * DEPENDENCIES: Spring MVC; API.md; imported frontend types.
 * ACCEPTANCE CRITERIA: valid calls return 501; invalid payloads return 400; SPA routes forward.
 */
package ua.yekomu.controller;

import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class InfrastructureContractTest {
    private final MockMvc mvc;

    @Autowired
    InfrastructureContractTest(MockMvc mvc) {
        this.mvc = mvc;
    }

    static Stream<Arguments> operations() {
        return Stream.of(
                Arguments.of("GET", "/api/demo/users", ""),
                Arguments.of("GET", "/api/helpers", ""),
                Arguments.of("GET", "/api/helpers/me", ""),
                Arguments.of("GET", "/api/orders", ""),
                Arguments.of("POST", "/api/orders", """
                        {"category":"groceries","address":"Demo address 1",
                         "preferredTime":"Tomorrow","comment":""}
                        """),
                Arguments.of("GET", "/api/orders/demo-order", ""),
                Arguments.of("GET", "/api/orders/demo-order/matches", ""),
                Arguments.of("POST", "/api/orders/demo-order/assign", "{\"helperId\":\"h-maria\"}"),
                Arguments.of("POST", "/api/orders/demo-order/accept", ""),
                Arguments.of("POST", "/api/orders/demo-order/depart", ""),
                Arguments.of("POST", "/api/orders/demo-order/arrive", ""),
                Arguments.of("POST", "/api/orders/demo-order/complete", ""),
                Arguments.of("POST", "/api/orders/demo-order/cancel", ""),
                Arguments.of("POST", "/api/orders/demo-order/receipt",
                        "{\"url\":\"/demo-receipt.svg\",\"amount\":287.40}"),
                Arguments.of("POST", "/api/orders/demo-order/payment-confirmation", ""),
                Arguments.of("POST", "/api/orders/demo-order/review",
                        "{\"rating\":5,\"tags\":[],\"comment\":\"\"}"));
    }

    @ParameterizedTest
    @MethodSource("operations")
    void unfinishedOperationsNeverClaimSuccess(String method, String path, String body) throws Exception {
        mvc.perform(request(HttpMethod.valueOf(method), path)
                        .header("X-Demo-User-Id", "demo-relative")
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isNotImplemented())
                .andExpect(jsonPath("$.error.code").value("not_implemented"));
    }

    @Test
    void rejectsMissingCreateFields() throws Exception {
        mvc.perform(post("/api/orders").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.code").value("validation_error"));
    }

    @Test
    void rejectsClientOwnedIdentityFields() throws Exception {
        mvc.perform(post("/api/orders").contentType(MediaType.APPLICATION_JSON).content("""
                        {"category":"groceries","address":"Demo address 1","preferredTime":"Tomorrow",
                         "comment":"","ordererId":"another-user"}
                        """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.code").value("invalid_request"));
    }

    @Test
    void nullReviewTagIsAValidationError() throws Exception {
        mvc.perform(post("/api/orders/demo-order/review").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"rating\":5,\"tags\":[null],\"comment\":\"\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void knownPageRoutesSupportDirectReloadWithoutCatchingUnknownApis() throws Exception {
        for (String path : new String[] {"/create", "/match", "/order", "/helper"}) {
            mvc.perform(get(path)).andExpect(forwardedUrl("/index.html"));
        }
        mvc.perform(get("/api/unknown")).andExpect(status().isNotFound());
    }
}
