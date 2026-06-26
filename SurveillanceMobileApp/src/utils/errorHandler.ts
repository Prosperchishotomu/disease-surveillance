import { Alert } from 'react-native';

export const errorHandler = {
  handle(error: any, context: string = 'Operation') {
    console.error(`[${context}]`, error);

    if (error.response) {
      // API error response
      const { status, data } = error.response;
      const message = data?.message || 'An error occurred';

      if (status === 401) {
        Alert.alert('Unauthorized', 'Please login again');
      } else if (status === 403) {
        Alert.alert('Access Denied', 'You do not have permission');
      } else if (status === 404) {
        Alert.alert('Not Found', 'The resource was not found');
      } else if (status === 500) {
        Alert.alert('Server Error', 'Please try again later');
      } else {
        Alert.alert('Error', message);
      }
    } else if (error.request) {
      // No response received
      Alert.alert('Network Error', 'Unable to connect to server');
    } else {
      // Error in request setup
      Alert.alert('Error', error.message || 'An unexpected error occurred');
    }
  },

  getErrorMessage(error: any): string {
    if (error.response?.data?.message) {
      return error.response.data.message;
    } else if (error.message) {
      return error.message;
    }
    return 'An unexpected error occurred';
  },
};
